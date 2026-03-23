// 动态体重趋势图组件
class DynamicWeightChart {
    constructor(chartElementId, userId = 1) {
        this.chartElementId = chartElementId;
        this.userId = userId;
        this.currentChart = null;
        this.currentDays = 10; // 默认显示10天
        this.apiBaseUrl = '/api';
        this.charts = {}; // 存储图表实例
        
        this.init();
    }
    
    init() {
        this.createChartContainer();
        this.loadData(this.currentDays);
    }
    
    createChartContainer() {
        const chartElement = document.getElementById(this.chartElementId);
        if (!chartElement) {
            console.error(`找不到id为"${this.chartElementId}"的元素`);
            return;
        }
        
        const chartContainer = chartElement.closest('.dashboard-card');
        if (!chartContainer) {
            console.error(`找不到包含${this.chartElementId}的.dashboard-card元素`);
            return;
        }
        
        // 添加时间范围选择器
        const timeRangeHtml = `
            <div class="flex items-center justify-between mb-4">
                <h3 class="font-semibold text-gray-800">体重趋势 (kg)</h3>
                <div class="flex space-x-2">
                    <button class="time-range-btn px-3 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50" data-days="10">近10天</button>
                    <button class="time-range-btn px-3 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50" data-days="30">近30天</button>
                    <button class="time-range-btn px-3 py-1 text-xs border border-gray-300 rounded-lg hover:bg-gray-50" data-days="90">近90天</button>
                </div>
            </div>
        `;
        
        // 查找包含体重趋势标题的div（新结构：包含h3的flex div）
        const titleDiv = chartContainer.querySelector('div:first-child');
        if (titleDiv && titleDiv.querySelector('h3') && titleDiv.classList.contains('flex')) {
            titleDiv.outerHTML = timeRangeHtml;
        } else {
            console.warn('找不到体重趋势标题元素，无法添加时间范围选择器');
            return;
        }
        
        // 添加事件监听器
        const buttons = chartContainer.querySelectorAll('.time-range-btn');
        if (buttons.length === 0) {
            console.warn('找不到任何时间范围选择按钮');
        }
        
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const days = parseInt(e.target.dataset.days);
                this.updateTimeRange(days);
                
                // 更新按钮状态
                buttons.forEach(b => {
                    b.classList.remove('bg-blue-100', 'text-blue-600', 'border-blue-300');
                });
                e.target.classList.add('bg-blue-100', 'text-blue-600', 'border-blue-300');
            });
        });
        
        // 设置默认按钮状态
        const defaultBtn = chartContainer.querySelector(`[data-days="${this.currentDays}"]`);
        if (defaultBtn) {
            defaultBtn.classList.add('bg-blue-100', 'text-blue-600', 'border-blue-300');
        } else {
            console.warn(`找不到data-days="${this.currentDays}"的按钮`);
            // 如果默认按钮不存在，尝试选择第一个按钮
            const firstBtn = chartContainer.querySelector('.time-range-btn');
            if (firstBtn) {
                firstBtn.classList.add('bg-blue-100', 'text-blue-600', 'border-blue-300');
            }
        }
    }
    
    async loadData(days = 10) {
        try {
            // 显示加载状态
            this.showLoadingState();
            
            const response = await fetch(`${this.apiBaseUrl}/analysis/weight/${this.userId}?days=${days}`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderChart(result.data);
                this.updateSummary(result.data, result.stats);
            } else {
                this.showErrorMessage('加载体重数据失败，请检查数据是否已录入');
                this.showFallbackChart();
            }
        } catch (error) {
            console.error('加载体重分析数据失败:', error);
            this.showErrorMessage('网络连接失败，请检查API服务状态');
            this.showFallbackChart();
        }
    }
    
    showLoadingState() {
        try {
            const chart = document.getElementById(this.chartElementId);
            if (!chart) {
                console.error(`找不到id为"${this.chartElementId}"的canvas元素`);
                return;
            }
            
            const ctx = chart.getContext('2d');
            if (!ctx) {
                console.error('无法获取canvas的2d上下文');
                return;
            }
            
            // 销毁已存在的图表
            if (this.charts.weightChart) {
                this.charts.weightChart.destroy();
            }
            
            if (this.currentChart) {
                this.currentChart.destroy();
            }
            
            // 在图表区域显示加载提示
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            
            ctx.fillStyle = '#6b7280';
            ctx.font = '16px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('加载中...', ctx.canvas.width / 2, ctx.canvas.height / 2);
        } catch (error) {
            console.error('显示加载状态失败:', error);
        }
    }
    
    renderChart(data) {
        try {
            if (!data || data.length === 0) {
                this.showFallbackChart();
                return;
            }
            
            // 准备图表数据
            const dates = [];
            const weights = [];
            
            // 按日期排序（从早到晚）
            const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
            
            sortedData.forEach(item => {
                if (item.weight) {
                    const date = new Date(item.date);
                    // 格式化日期为 MM/DD 格式
                    const formattedDate = `${date.getMonth() + 1}/${date.getDate()}`;
                    dates.push(formattedDate);
                    weights.push(item.weight);
                }
            });
            
            if (weights.length === 0) {
                this.showFallbackChart();
                return;
            }
            
            const chart = document.getElementById(this.chartElementId);
            if (!chart) {
                console.error(`在renderChart中找不到id为"${this.chartElementId}"的canvas元素`);
                return;
            }
            
            const ctx = chart.getContext('2d');
            if (!ctx) {
                console.error('无法获取canvas的2d上下文');
                return;
            }
            
            // 销毁已存在的图表
            if (this.charts.weightChart) {
                this.charts.weightChart.destroy();
            }
            
            // 如果已有图表，先销毁（兼容旧代码）
            if (this.currentChart) {
                this.currentChart.destroy();
            }
            
            // 计算y轴范围，添加适当边距
            const minWeight = Math.min(...weights);
            const maxWeight = Math.max(...weights);
            const range = maxWeight - minWeight;
            const margin = range * 0.1; // 10%边距
            
            this.charts.weightChart = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: dates,
                    datasets: [{
                        label: '体重 (kg)',
                        data: weights,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4,
                        pointRadius: dates.length <= 30 ? 4 : 2, // 根据数据点数量调整点大小
                        pointHoverRadius: 6
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: { display: false },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    return `体重: ${context.parsed.y.toFixed(1)} kg`;
                                },
                                title: function(context) {
                                    return `日期: ${context[0].label}`;
                                }
                            }
                        },
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: { 
                            beginAtZero: false,
                            min: minWeight - margin,
                            max: maxWeight + margin,
                            grid: { color: 'rgba(0,0,0,0.05)' },
                            title: { display: true, text: '体重 (kg)' }
                        },
                        x: { 
                            grid: { display: false },
                            ticks: {
                                maxTicksLimit: dates.length > 30 ? 10 : dates.length // 控制x轴标签数量
                            }
                        }
                    }
                }
            });
            
            // 保持兼容性，设置currentChart引用
            this.currentChart = this.charts.weightChart;
        } catch (error) {
            console.error('渲染图表失败:', error);
        }
    }
    
    updateSummary(data, stats = {}) {
        if (!data || data.length === 0) {
            this.updateSummaryWithFallback();
            return;
        }
        
        // 使用后端返回的统计信息，如果没有则使用前端计算
        const currentWeight = stats.current_weight || 
                           (data.length > 0 ? data[0].weight : null); // 最新体重（第一条数据）
        
        // 7日变化使用后端计算的波动值（最大体重-最小体重）
        const weeklyChange = stats.weekly_change !== undefined ? stats.weekly_change : 0;
        
        // 更新显示区域
        const card = document.getElementById(this.chartElementId).closest('.dashboard-card');
        const summaryContainer = card.querySelector('.flex.justify-between');
        
        if (summaryContainer) {
            const weightValues = summaryContainer.querySelectorAll('.text-lg.font-bold');
            if (weightValues.length >= 3) {
                // 当前体重（当天数据）
                if (currentWeight !== null && currentWeight !== undefined) {
                    weightValues[0].textContent = `${currentWeight.toFixed(1)} kg`;
                } else {
                    weightValues[0].textContent = '暂无数据';
                }
                
                // 7日变化（波动值，最大体重-最小体重）
                const weeklyChangeElement = weightValues[1];
                weeklyChangeElement.textContent = `${weeklyChange >= 0 ? '+' : ''}${weeklyChange.toFixed(1)} kg`;
                // 7日波动使用中性颜色，因为波动是幅度的绝对值，没有方向性
                weeklyChangeElement.className = 'text-lg font-bold text-blue-600';
                
                // 目标体重保持不变
            }
        }
    }
    
    updateSummaryWithFallback() {
        // 当没有数据时显示默认值
        const card = document.getElementById(this.chartElementId).closest('.dashboard-card');
        const summaryContainer = card.querySelector('.flex.justify-between');
        
        if (summaryContainer) {
            const weightValues = summaryContainer.querySelectorAll('.text-lg.font-bold');
            if (weightValues.length >= 3) {
                weightValues[0].textContent = '暂无数据';
                weightValues[1].textContent = '0.0 kg';
                // 目标体重保持不变
            }
        }
    }
    
    showFallbackChart() {
        try {
            const chart = document.getElementById(this.chartElementId);
            if (!chart) {
                console.error(`在showFallbackChart中找不到id为"${this.chartElementId}"的canvas元素`);
                return;
            }
            
            const ctx = chart.getContext('2d');
            if (!ctx) {
                console.error('无法获取canvas的2d上下文');
                return;
            }
            
            if (this.currentChart) {
                this.currentChart.destroy();
            }
            
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            ctx.fillStyle = '#f8fafc';
            ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
            
            ctx.fillStyle = '#9ca3af';
            ctx.font = '14px system-ui';
            ctx.textAlign = 'center';
            ctx.fillText('暂无体重数据，请先录入数据', ctx.canvas.width / 2, ctx.canvas.height / 2);
        } catch (error) {
            console.error('显示备选图表失败:', error);
        }
    }
    
    showErrorMessage(message) {
        console.error(message);
        try {
            // 可以添加toast通知或页面提示
            const chart = document.getElementById(this.chartElementId);
            if (!chart) {
                console.warn('无法显示错误消息，因为找不到canvas元素');
                return;
            }
            
            const card = chart.closest('.dashboard-card');
            if (!card) {
                console.warn('无法显示错误消息，因为找不到dashboard-card');
                return;
            }
            
            // 在卡片顶部添加错误提示
            let errorDiv = card.querySelector('.error-message');
            if (!errorDiv) {
                errorDiv = document.createElement('div');
                errorDiv.className = 'error-message bg-red-50 text-red-700 p-2 text-sm rounded mb-4';
                
                // 找到卡片中的第一个内容div
                const firstContentDiv = card.querySelector('div:first-child');
                if (firstContentDiv) {
                    firstContentDiv.after(errorDiv);
                } else {
                    card.prepend(errorDiv);
                }
            }
            errorDiv.textContent = message;
            
            // 3秒后自动消失
            setTimeout(() => {
                if (errorDiv && errorDiv.parentNode) {
                    errorDiv.remove();
                }
            }, 3000);
        } catch (error) {
            console.error('显示错误消息失败:', error);
        }
    }
    
    updateTimeRange(days) {
        this.currentDays = days;
        this.loadData(days);
    }
}

// 初始化动态体重图表
document.addEventListener('DOMContentLoaded', function() {
    try {
        const weightChart = new DynamicWeightChart('weightChart', 1);
    } catch (error) {
        console.error('初始化动态体重图表失败:', error);
    }
});