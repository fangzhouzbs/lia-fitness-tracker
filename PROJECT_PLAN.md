# Lea Fitness - 个人运动员分析平台

## 项目概述
为Léa创建的个人运动员分析平台，用于记录日常运动和饮食情况，并提供专业分析。

## 核心功能（根据"重要参数.txt"）

### 1. 每日追踪
**身体指标**
- 体重 (kg)
- 体脂率 (%) 
- 能量水平 (1-10)
- 疲劳评分 (1-10)

**睡眠**
- 睡眠小时数
- 睡眠质量 (1-10)

**营养摄入**
- 卡路里 (kcal)
- 蛋白质 (g)
- 碳水化合物 (g)
- 脂肪 (g)

**训练**
- 训练类型
- 训练时长 (分钟)
- 训练负荷（公式: sets × reps × weight × RPE）

**生活方式**
- 压力评分 (1-10)
- 步数

### 2. 分析引擎
**恢复评分公式**
```
Recovery = 0.35 × SleepHours + 0.25 × SleepQuality + 0.20 × Energy - 0.10 × Stress - 0.10 × Fatigue
```

**疲劳积累模型**
```
FatigueToday = PreviousFatigue × 0.8 + TrainingLoad × 0.3 + Stress × 0.2 - SleepHours × 0.2
```

**准备度评分**
```
Readiness = 0.30 × SleepScore + 0.20 × Energy + 0.20 × Recovery + 0.15 × NutritionScore + 0.15 × (10 - Fatigue)
```

**训练负荷公式**
```
TrainingLoad = Sets × Reps × Weight × RPE
```

### 3. 相关性分析
- 睡眠 vs 能量
- 碳水化合物 vs 训练表现
- 压力 vs 疲劳
- 卡路里 vs 体重变化

### 4. 洞察引擎
- AI生成个性化洞察
- 相关性热力图
- 长期趋势分析

## 网站页面结构

### 主要页面
1. **仪表板** (Dashboard) - 主页面，概览所有关键指标
2. **每日记录** (Daily Log) - 录入每日数据
3. **分析报告** (Analytics) - 详细分析和图表
4. **洞察发现** (Insights) - AI生成洞察和建议
5. **历史记录** (History) - 查看历史数据
6. **个人设置** (Settings) - 用户配置

### 子页面
- **体重趋势分析**
- **能量水平分析** 
- **睡眠质量报告**
- **营养平衡分析**
- **训练负荷跟踪**
- **压力管理报告**

## 技术架构

### 前端
- **框架**: HTML5 + CSS3 + JavaScript (快速原型)
- **CSS框架**: Tailwind CSS
- **图表库**: Chart.js
- **响应式**: 移动优先设计
- **部署**: 华为云6868端口

### 后端 (待实现)
- **框架**: Python FastAPI
- **数据库**: SQLite/MySQL (初期)
- **分析库**: Pandas, NumPy
- **算法**: 上述运动科学公式

### 数据库设计
```sql
-- Users表
CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    email TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DailyMetrics表
CREATE TABLE daily_metrics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date DATE,
    weight FLOAT,
    body_fat FLOAT,
    energy_score INTEGER,
    fatigue_score INTEGER,
    sleep_hours FLOAT,
    sleep_quality INTEGER,
    stress_score INTEGER,
    steps INTEGER,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Nutrition表
CREATE TABLE nutrition (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date DATE,
    calories INTEGER,
    protein FLOAT,
    carbs FLOAT,
    fat FLOAT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Training表
CREATE TABLE training (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date DATE,
    training_type TEXT,
    duration_minutes INTEGER,
    sets INTEGER,
    reps INTEGER,
    weight_kg FLOAT,
    rpe_score FLOAT,
    training_load FLOAT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Analytics表
CREATE TABLE analytics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    date DATE,
    recovery_score FLOAT,
    readiness_score FLOAT,
    fitness_model FLOAT,
    fatigue_model FLOAT,
    insights TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
);
```

## 开发计划（今晚完成）

### 第一阶段：UI设计 (2-3小时)
1. 创建基础HTML/CSS/JS结构
2. 设计仪表板页面
3. 设计每日记录表单
4. 设计分析报告页面
5. 确保响应式设计

### 第二阶段：后端实现 (2-3小时)
1. 创建FastAPI后端
2. 实现数据库连接
3. 实现核心算法
4. 创建API端点

### 第三阶段：部署 (1小时)
1. 配置华为云服务器
2. 部署到6868端口
3. 测试功能完整性

## 设计原则
1. **移动优先** - 确保在手机上使用体验良好
2. **数据可视化** - 图表清晰易懂
3. **简洁直观** - 减少学习成本
4. **专业感** - 体现运动科学专业性
5. **个性化** - 为Léa定制化设计

## 颜色方案
参考运动科学主题：
- 主色：深蓝色（专业、信任）
- 强调色：橙色（能量、活力）
- 成功色：绿色（健康、成长）
- 警告色：黄色（注意、调整）
- 危险色：红色（风险、警告）

## 字体选择
1. 主标题：Inter 或 Roboto Condensed（现代感）
2. 正文：Open Sans 或 Lato（易读性）
3. 数字：Montserrat 或 Poppins（清晰度）

## 响应式断点
- 手机：< 640px
- 平板：640px - 1024px  
- 桌面：> 1024px

## 性能目标
- 首次加载时间 < 3秒
- 移动端性能得分 > 85
- 可访问性得分 > 90
- SEO基础优化

## 下一步
开始创建HTML原型，优先完成仪表板和每日记录页面。