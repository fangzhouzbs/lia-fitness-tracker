// 动态体重趋势图组件
class DynamicWeightChart {
    constructor(chartElementId, userId = 1) {
        this.chartElementId = chartElementId;
        this.userId = userId;
        this.currentChart = null;
        this.currentDays = 10; // 默认显示10天
        this.apiBaseUrl = '/api';
        
        this.init();
    }
    
    init() {
        this.createChartContainer();
        this.loadData(this.currentDays);
    }
    
    createChartContainer() {
        const chartContainer = document.querySelector(`#${this.chartElementId}`).closest('.dashboard-card');
        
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
        
        chartContainer.querySelector('h3').closest('div').outerHTML = timeRangeHtml;
        
        // 添加事件监听器
        chartContainer.querySelectorAll('.time-range-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const days = parseInt(e.target.dataset.days);
                this.updateTimeRange(days);
                
                // 更新按钮状态
                chartContainer.querySelectorAll('.time-range-btn').forEach(b => {
                    b.classList.remove('bg-blue-100', 'text-blue-600', 'border-blue-300');
                });
                e.target.classList.add('bg-blue-100', 'text-blue-600', 'border-blue-300');
            });
        });
        
        // 设置默认按钮状态
        chartContainer.querySelector(`[data-days="${this.currentDays}"]`).classList.add('bg-blue-100', 'text-blue-600', 'border-blue-300');
    }
    
    async loadData(days = 10) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analysis/weight/${this.userId}?days=${days}`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderChart(result.data);
                this.updateSummary(result.data);
            } else {
                this.showErrorMessage('加载体重数据失败');
            }
        } catch (error) {
            console.error('加载体重分析数据失败:', error);
            this.showErrorMessage('网络连接失败');
        }
    }
    
    renderChart(data) {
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
        
        const ctx = document.getElementById(this.chartElementId).getContext('2d');
        
        // 如果已有图表，先销毁
        if (this.currentChart) {
            this.currentChart.destroy();
        }
        
        this.currentChart = new Chart(ctx, {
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
                                return `体重: ${context.parsed.y} kg`;
                            }
                        }
                    }
                },
                scales: {
                    y: { 
                        beginAtZero: false,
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
    }
    
    updateSummary(data) {
        if (!data || data.length === 0) return;
        
        const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
        
        // 获取有效体重数据
        const validWeights = sortedData.filter(item => item.weight).map(item => item.weight);
        if (validWeights.length === 0) return;
        
        const currentWeight = validWeights[validWeights.length - 1]; // 最新体重
        const oldestWeight = validWeights[0]; // 最老体重
        const weightChange = currentWeight - oldestWeight;
        
        // 更新显示区域
        const card = document.getElementById(this.chartElementId).closest('.dashboard-card');
        const summaryContainer = card.querySelector('.flex.justify-between');
        
        if (summaryContainer) {
            const weightValues = summaryContainer.querySelectorAll('.text-lg.font-bold');
            if (weightValues.length >= 2) {
                // 当前体重
                weightValues[0].textContent = `${currentWeight} kg`;
                
                // 变化量
                const changeElement = weightValues[1];
                changeElement.textContent = `${weightChange >= 0 ? '+' : ''}${weightChange.toFixed(1)} kg`;
                changeElement.className = weightChange < 0 ? 'text-lg font-bold text-green-600' : 'text-lg font-bold text-red-600';
            }
        }
    }
    
    showFallbackChart() {
        const ctx = document.getElementById(this.chartElementId).getContext('2d');
        
        if (this.currentChart) {
            this.currentChart.destroy();
        }
        
        this.currentChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: ['无数据'],
                datasets: [{
                    label: '体重 (kg)',
                    data: [0],
                    borderColor: '#d1d5db',
                    backgroundColor: 'rgba(209, 213, 219, 0.1)',
                    borderWidth: 1,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { enabled: false }
                },
                scales: {
                    y: { display: false },
                    x: { display: false }
                }
            }
        });
    }
    
    showErrorMessage(message) {
        console.error(message);
        // 可以在这里添加更友好的错误提示
    }
    
    updateTimeRange(days) {
        this.currentDays = days;
        this.loadData(days);
    }
}

// 初始化动态体重图表
document.addEventListener('DOMContentLoaded', function() {
    const weightChart = new DynamicWeightChart('weightChart', 1);
});