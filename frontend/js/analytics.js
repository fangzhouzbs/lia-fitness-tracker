// Analytics页面动态数据加载
class AnalyticsDashboard {
    constructor() {
        this.apiBaseUrl = '/api';
        this.currentDays = 14; // 默认14天
        this.charts = {};
        this.init();
    }
    
    init() {
        this.bindTimeRangeButtons();
        this.loadAllData(this.currentDays);
    }
    
    // 绑定时间范围按钮事件
    bindTimeRangeButtons() {
        const buttons = document.querySelectorAll('.time-range-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const days = parseInt(e.target.dataset.days);
                this.updateTimeRange(days);
                
                // 更新按钮状态
                buttons.forEach(b => {
                    b.classList.remove('bg-blue-600', 'text-white');
                    b.classList.add('bg-gray-100', 'text-gray-700');
                });
                e.target.classList.remove('bg-gray-100', 'text-gray-700');
                e.target.classList.add('bg-blue-600', 'text-white');
            });
        });
        
        // 设置默认选中14天
        const defaultBtn = document.querySelector('[data-days="14"]');
        if (defaultBtn) {
            defaultBtn.classList.remove('bg-gray-100', 'text-gray-700');
            defaultBtn.classList.add('bg-blue-600', 'text-white');
        }
    }
    
    updateTimeRange(days) {
        this.currentDays = days;
        this.loadAllData(days);
        
        // 更新时间范围显示
        const dateRangeEl = document.getElementById('date-range-display');
        if (dateRangeEl) {
            const endDate = new Date();
            const startDate = new Date();
            startDate.setDate(startDate.getDate() - days);
            
            const formatDate = (date) => {
                const month = date.getMonth() + 1;
                const day = date.getDate();
                return `${month}月${day}日`;
            };
            
            dateRangeEl.textContent = `数据范围：${formatDate(startDate)} - ${formatDate(endDate)}`;
        }
    }
    
    async loadAllData(days) {
        try {
            await Promise.all([
                this.loadSummaryData(days),
                this.loadChartData(days)
            ]);
        } catch (error) {
            console.error('加载分析数据失败:', error);
        }
    }
    
    // 加载汇总统计数据
    async loadSummaryData(days) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analytics/summary/1?days=${days}`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.updateSummaryStats(result.data);
            } else {
                console.error('加载汇总数据失败');
            }
        } catch (error) {
            console.error('加载汇总数据失败:', error);
        }
    }
    
    // 更新汇总统计显示
    updateSummaryStats(data) {
        const { summary, comparison, date_range } = data;
        
        // 训练天数
        const trainingDaysEl = document.getElementById('stat-training-days');
        if (trainingDaysEl && summary) {
            trainingDaysEl.textContent = summary.training_days || 0;
        }
        
        // 总训练时长（从数据库计算或使用记录数*1小时估算）
        const totalHoursEl = document.getElementById('stat-total-hours');
        if (totalHoursEl && summary) {
            const hours = summary.sleep_records ? (summary.sleep_records * 1.5).toFixed(1) : '0';
            totalHoursEl.textContent = `${hours}h`;
        }
        
        // 总训练负荷
        const totalLoadEl = document.getElementById('stat-total-load');
        if (totalLoadEl && summary) {
            totalLoadEl.textContent = summary.total_training_load ? Math.round(summary.total_training_load).toLocaleString() : '0';
        }
        
        // 体重变化
        const weightChangeEl = document.getElementById('stat-weight-change');
        if (weightChangeEl && summary) {
            if (summary.min_weight && summary.max_weight) {
                const change = summary.max_weight - summary.min_weight;
                const sign = change >= 0 ? '+' : '';
                weightChangeEl.textContent = `${sign}${change.toFixed(1)}kg`;
            } else {
                weightChangeEl.textContent = '0kg';
            }
        }
        
        // 更新详细指标对比表
        this.updateComparisonTable(comparison);
    }
    
    // 更新详细指标对比表
    updateComparisonTable(comparison) {
        if (!comparison) return;
        
        // 平均能量
        this.updateTableRow('能源', comparison.current_avg_energy, comparison.previous_avg_energy, comparison.energy_change_pct);
        
        // 平均睡眠
        this.updateTableRow('睡眠', comparison.current_avg_sleep, comparison.previous_avg_sleep, comparison.sleep_change_pct, 'h');
        
        // 训练频率
        this.updateTableRow('训练频率', comparison.current_training_freq, comparison.previous_training_freq, comparison.training_freq_change_pct, '次/周');
        
        // 平均训练负荷
        this.updateTableRow('训练负荷', comparison.current_avg_load, comparison.previous_avg_load, comparison.load_change_pct);
        
        // 蛋白质摄入
        this.updateTableRow('蛋白质', comparison.current_avg_protein, comparison.previous_avg_protein, comparison.protein_change_pct, 'g');
        
        // 压力水平
        if (comparison.current_avg_stress !== null && comparison.previous_avg_stress !== null) {
            this.updateTableRow('压力', comparison.current_avg_stress, comparison.previous_avg_stress, comparison.stress_change_pct);
        }
    }
    
    updateTableRow(metric, current, previous, changePct, unit = '') {
        const rows = document.querySelectorAll('tbody tr');
        rows.forEach(row => {
            const cells = row.querySelectorAll('td');
            if (cells.length >= 4) {
                const metricCell = cells[0].textContent;
                if (metricCell.includes(metric) || (metric === '能源' && metricCell.includes('能量'))) {
                    // 本周数据
                    if (cells[1]) cells[1].textContent = current ? (unit === 'h' ? `${current.toFixed(1)}${unit}` : unit === 'g' ? `${Math.round(current)}g` : current.toFixed(1)) : '-';
                    // 上周数据
                    if (cells[2]) cells[2].textContent = previous ? (unit === 'h' ? `${previous.toFixed(1)}${unit}` : unit === 'g' ? `${Math.round(previous)}g` : previous.toFixed(1)) : '-';
                    // 变化百分比
                    if (cells[3] && changePct !== undefined) {
                        const sign = changePct >= 0 ? '+' : '';
                        const colorClass = changePct >= 0 ? 'text-green-600' : 'text-red-600';
                        cells[3].className = `py-3 ${colorClass}`;
                        cells[3].textContent = `${sign}${changePct.toFixed(1)}%`;
                    }
                }
            }
        });
    }
    
    // 加载图表数据
    async loadChartData(days) {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analytics/charts/1?days=${days}`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderAllCharts(result.data);
            } else {
                console.error('加载图表数据失败');
            }
        } catch (error) {
            console.error('加载图表数据失败:', error);
        }
    }
    
    // 渲染所有图表
    renderAllCharts(data) {
        this.renderWeeklyLoadChart(data.weekly_load);
        this.renderBodyCompChart(data.body_composition);
        this.renderEnergyDistChart(data.energy_distribution);
        this.renderSleepTrendChart(data.sleep_trend);
    }
    
    // 渲染周训练负荷图表
    renderWeeklyLoadChart(data) {
        const canvas = document.getElementById('weeklyLoadChart');
        if (!canvas) return;
        
        // 销毁已存在的图表
        if (this.charts.weeklyLoad) {
            this.charts.weeklyLoad.destroy();
        }
        
        const ctx = canvas.getContext('2d');
        
        // 准备数据
        const labels = [];
        const values = [];
        
        if (data && data.length > 0) {
            const dayNames = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
            data.forEach(item => {
                const date = new Date(item.date);
                labels.push(dayNames[date.getDay()]);
                values.push(item.training_load || 0);
            });
        } else {
            // 无数据时显示提示
            labels.push('无数据');
            values.push(0);
        }
        
        this.charts.weeklyLoad = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [{
                    label: '训练负荷',
                    data: values,
                    backgroundColor: values.map(v => v > 0 ? '#3b82f6' : '#e5e7eb'),
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
    
    // 渲染身体成分图表
    renderBodyCompChart(data) {
        const canvas = document.getElementById('bodyCompChart');
        if (!canvas) return;
        
        if (this.charts.bodyComp) {
            this.charts.bodyComp.destroy();
        }
        
        const ctx = canvas.getContext('2d');
        
        const labels = [];
        const weightData = [];
        const muscleData = [];
        const fatData = [];
        
        if (data && data.length > 0) {
            data.forEach(item => {
                const date = new Date(item.date);
                labels.push(`${date.getMonth() + 1}/${date.getDate()}`);
                weightData.push(item.weight);
                muscleData.push(item.muscle_mass);
                fatData.push(item.body_fat);
            });
        }
        
        this.charts.bodyComp = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: '体重', data: weightData, borderColor: '#3b82f6', tension: 0.4 },
                    { label: '肌肉量', data: muscleData, borderColor: '#10b981', tension: 0.4 },
                    { label: '体脂', data: fatData, borderColor: '#f97316', tension: 0.4 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: {
                    y: { grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
    
    // 渲染能量分布图表
    renderEnergyDistChart(data) {
        const canvas = document.getElementById('energyDistChart');
        if (!canvas) return;
        
        if (this.charts.energyDist) {
            this.charts.energyDist.destroy();
        }
        
        const ctx = canvas.getContext('2d');
        
        const highEnergy = data?.high_energy || 0;
        const mediumEnergy = data?.medium_energy || 0;
        const lowEnergy = data?.low_energy || 0;
        
        this.charts.energyDist = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['高能量 (8-10)', '中能量 (5-7)', '低能量 (1-4)'],
                datasets: [{
                    data: [highEnergy, mediumEnergy, lowEnergy],
                    backgroundColor: ['#10b981', '#f59e0b', '#ef4444']
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } }
            }
        });
    }
    
    // 渲染睡眠质量趋势图表
    renderSleepTrendChart(data) {
        const canvas = document.getElementById('sleepTrendChart');
        if (!canvas) return;
        
        if (this.charts.sleepTrend) {
            this.charts.sleepTrend.destroy();
        }
        
        const ctx = canvas.getContext('2d');
        
        const labels = [];
        const durationData = [];
        const qualityData = [];
        
        if (data && data.length > 0) {
            data.forEach(item => {
                const date = new Date(item.date);
                labels.push(`${date.getMonth() + 1}/${date.getDate()}`);
                durationData.push(item.sleep_duration);
                qualityData.push(item.sleep_quality);
            });
        }
        
        this.charts.sleepTrend = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    { label: '睡眠时长', data: durationData, borderColor: '#8b5cf6', fill: true, backgroundColor: 'rgba(139, 92, 246, 0.1)', tension: 0.4 },
                    { label: '睡眠质量', data: qualityData, borderColor: '#06b6d4', fill: true, backgroundColor: 'rgba(6, 182, 212, 0.1)', tension: 0.4 }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { position: 'bottom' } },
                scales: {
                    y: { min: 0, max: 10, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
}

// 初始化分析看板
document.addEventListener('DOMContentLoaded', function() {
    try {
        const analytics = new AnalyticsDashboard();
    } catch (error) {
        console.error('初始化分析看板失败:', error);
    }
});