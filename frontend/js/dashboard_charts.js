// 动态仪表板图表组件
class DashboardCharts {
    constructor() {
        this.apiBaseUrl = '/api';
        this.charts = {}; // 存储图表实例
        this.init();
    }
    
    init() {
        this.loadEnergyChart();
        this.loadSleepEnergyChart();
        this.loadTrainingFatigueChart();
    }
    
    // 能量趋势图
    async loadEnergyChart() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analysis/energy/1?days=7`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderEnergyChart(result.data);
            } else {
                console.error('加载能量趋势数据失败');
            }
        } catch (error) {
            console.error('加载能量趋势数据失败:', error);
        }
    }
    
    renderEnergyChart(data) {
        if (!data || data.length === 0) return;
        
        // 准备图表数据
        const dates = [];
        const energyLevels = [];
        
        // 按日期顺序排序
        const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
        
        sortedData.forEach(item => {
            if (item.avg_energy) {
                const date = new Date(item.date);
                // 格式化日期为 MM/DD 格式（如：3/23）
                const formattedDate = `${date.getMonth() + 1}/${date.getDate()}`;
                dates.push(formattedDate);
                energyLevels.push(item.avg_energy);
            }
        });
        
        const canvas = document.getElementById('energyChart');
        if (!canvas) {
            console.error('找不到能量趋势图的canvas元素');
            return;
        }
        
        const ctx = canvas.getContext('2d');
        
        // 销毁已存在的图表，并重置Canvas
        if (this.charts.energyChart) {
            try {
                this.charts.energyChart.destroy();
                this.charts.energyChart = null;
            } catch (e) {
                console.warn('销毁能量图表时出错:', e);
            }
        }
        
        this.charts.energyChart = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: dates,
                datasets: [{
                    label: '能量',
                    data: energyLevels,
                    backgroundColor: '#3b82f6',
                    borderRadius: 6
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, max: 10, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { 
                        grid: { display: false },
                        ticks: {
                            maxTicksLimit: dates.length > 10 ? 7 : dates.length // 控制横轴标签数量
                        }
                    }
                }
            }
        });
    }
    
    // 睡眠 vs 能量图
    async loadSleepEnergyChart() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analysis/sleep-energy/1?days=30`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderSleepEnergyChart(result.data);
            } else {
                console.error('加载睡眠能量数据失败');
            }
        } catch (error) {
            console.error('加载睡眠能量数据失败:', error);
        }
    }
    
    renderSleepEnergyChart(data) {
        if (!data || data.length === 0) return;
        
        const scatterData = data.map(item => ({
            x: item.sleep_duration,
            y: item.avg_energy
        }));
        
        const canvas = document.getElementById('sleepEnergyChart');
        if (!canvas) {
            console.error('找不到睡眠能量图的canvas元素');
            return;
        }
        
        const ctx = canvas.getContext('2d');
        
        // 销毁已存在的图表，并重置Canvas
        if (this.charts.sleepEnergyChart) {
            try {
                this.charts.sleepEnergyChart.destroy();
                this.charts.sleepEnergyChart = null;
            } catch (e) {
                console.warn('销毁睡眠能量图表时出错:', e);
            }
        }
        
        this.charts.sleepEnergyChart = new Chart(ctx, {
            type: 'scatter',
            data: {
                datasets: [{
                    label: '睡眠 vs 能量',
                    data: scatterData,
                    backgroundColor: '#10b981',
                    pointRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    x: { 
                        title: { display: true, text: '睡眠时长 (小时)' }, 
                        min: 5.5, max: 9 
                    },
                    y: { 
                        title: { display: true, text: '能量评分 (1-10)' }, 
                        min: 3, max: 10 
                    }
                }
            }
        });
    }
    
    // 训练负荷 vs 疲劳图
    async loadTrainingFatigueChart() {
        try {
            const response = await fetch(`${this.apiBaseUrl}/analysis/training-fatigue/1?days=7`);
            const result = await response.json();
            
            if (response.ok && result.status === "success") {
                this.renderTrainingFatigueChart(result.data);
            } else {
                console.error('加载训练疲劳数据失败');
            }
        } catch (error) {
            console.error('加载训练疲劳数据失败:', error);
        }
    }
    
    renderTrainingFatigueChart(data) {
        if (!data || data.length === 0) return;
        
        // 准备训练负荷数据
        const trainingLoadData = [];
        const fatigueData = [];
        const labels = [];
        
        // 按日期顺序排序
        const sortedData = [...data].sort((a, b) => new Date(a.date) - new Date(b.date));
        
        sortedData.forEach((item, index) => {
            labels.push(`D-${sortedData.length - 1 - index}`);
            trainingLoadData.push(item.training_load);
            fatigueData.push(item.fatigue_accumulation);
        });
        
        // 最后一个标签改为"今日"
        labels[labels.length - 1] = '今日';
        
        const canvas = document.getElementById('trainingFatigueChart');
        if (!canvas) {
            console.error('找不到训练疲劳图的canvas元素');
            return;
        }
        
        const ctx = canvas.getContext('2d');
        
        // 销毁已存在的图表，并重置Canvas
        if (this.charts.trainingFatigueChart) {
            try {
                this.charts.trainingFatigueChart.destroy();
                this.charts.trainingFatigueChart = null;
            } catch (e) {
                console.warn('销毁训练疲劳图表时出错:', e);
            }
        }
        
        this.charts.trainingFatigueChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: '训练负荷',
                        data: trainingLoadData,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    },
                    {
                        label: '疲劳评分',
                        data: fatigueData,
                        borderColor: '#f59e0b',
                        backgroundColor: 'rgba(245, 158, 11, 0.1)',
                        borderWidth: 2,
                        fill: true,
                        tension: 0.4
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: true, position: 'bottom' } },
                scales: {
                    y: { beginAtZero: true, grid: { color: 'rgba(0,0,0,0.05)' } },
                    x: { grid: { display: false } }
                }
            }
        });
    }
}

// 初始化动态图表
document.addEventListener('DOMContentLoaded', function() {
    try {
        const dashboardCharts = new DashboardCharts();
    } catch (error) {
        console.error('初始化动态图表失败:', error);
    }
});