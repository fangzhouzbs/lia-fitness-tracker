-- Lea Fitness 数据库 Schema
-- 基于重要参数.txt的运动科学数据模型

-- 创建数据库
CREATE DATABASE IF NOT EXISTS lea_fitness CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE lea_fitness;

-- 用户表
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255),
    gender ENUM('male', 'female', 'other'),
    birth_date DATE,
    height DECIMAL(5,2),  -- cm
    target_weight DECIMAL(5,2),  -- kg
    target_body_fat DECIMAL(4,1),  -- %
    target_muscle_mass DECIMAL(5,2),  -- kg
    daily_calorie_target INT,
    daily_protein_target INT,  -- g
    daily_carbs_target INT,  -- g
    daily_fat_target INT,  -- g
    weekly_training_days INT DEFAULT 5,
    sleep_target_hours DECIMAL(3,1) DEFAULT 8.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 每日指标主表
CREATE TABLE IF NOT EXISTS daily_metrics (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    
    -- 身体指标
    weight DECIMAL(5,2),  -- kg
    body_fat DECIMAL(4,1),  -- %
    muscle_mass DECIMAL(5,2),  -- kg
    water_content DECIMAL(4,1),  -- %
    
    -- 睡眠数据
    sleep_duration DECIMAL(4,1),  -- 小时
    sleep_quality INT,  -- 1-10
    sleep_start TIME,
    sleep_end TIME,
    
    -- 能量水平
    morning_energy INT,  -- 1-10
    midday_energy INT,   -- 1-10
    evening_energy INT,  -- 1-10
    avg_energy DECIMAL(4,1),  -- 平均能量
    
    -- 营养摄入
    calories INT,  -- kcal
    carbs DECIMAL(6,1),  -- g
    protein DECIMAL(6,1),  -- g
    fat DECIMAL(6,1),  -- g
    fiber DECIMAL(6,1),  -- g
    
    -- 训练参数
    training_duration INT,  -- 分钟
    training_rpe INT,       -- 1-10
    
    -- 计算指标
    training_load INT,  -- 训练负荷 = Sets × Reps × Weight × RPE
    recovery_score DECIMAL(4,1),  -- 恢复评分
    fatigue_accumulation DECIMAL(4,1),  -- 疲劳积累
    readiness_score DECIMAL(4,1),  -- 准备度评分
    
    -- 压力与恢复
    stress_level INT,  -- 1-10
    doms INT,  -- 延迟性肌肉酸痛 1-10
    recovery_feel INT,  -- 主观恢复感受 1-10
    
    -- 备注
    notes TEXT,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    UNIQUE KEY unique_user_date (user_id, date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_date (date),
    INDEX idx_user_date (user_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 训练动作详情表
CREATE TABLE IF NOT EXISTS training_exercises (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    exercise_name VARCHAR(100) NOT NULL,
    sets INT,
    reps INT,
    weight DECIMAL(6,2),  -- kg
    rpe INT,  -- 1-10
    training_load INT,  -- 该动作的训练负荷
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 训练类型表
CREATE TABLE IF NOT EXISTS training_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    icon VARCHAR(50)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 插入默认训练类型
INSERT INTO training_types (name, description, icon) VALUES
('strength', '力量训练', 'dumbbell'),
('cardio', '有氧训练', 'running'),
('hiit', '高强度间歇训练', 'heartbeat'),
('stretching', '拉伸', 'expand'),
('yoga', '瑜伽', 'om');

-- 用户训练类型关联表
CREATE TABLE IF NOT EXISTS user_training_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    training_type_id INT NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (training_type_id) REFERENCES training_types(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 恢复活动表
CREATE TABLE IF NOT EXISTS recovery_activities (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    description TEXT,
    effectiveness_score DECIMAL(3,2)  -- 效果评分
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 插入默认恢复活动
INSERT INTO recovery_activities (name, description, effectiveness_score) VALUES
('foamRolling', '泡沫轴', 0.75),
('massage', '按摩', 0.85),
('stretching', '拉伸', 0.70),
('coldShower', '冷水澡', 0.65),
('sleepExtra', '额外睡眠', 0.90),
('meditation', '冥想', 0.80);

-- 用户恢复活动记录
CREATE TABLE IF NOT EXISTS user_recovery_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    date DATE NOT NULL,
    recovery_activity_id INT NOT NULL,
    duration_mins INT,
    effectiveness_rating INT,  -- 1-10
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (recovery_activity_id) REFERENCES recovery_activities(id) ON DELETE CASCADE,
    INDEX idx_user_date (user_id, date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 分析结果缓存表
CREATE TABLE IF NOT EXISTS analytics_cache (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    analysis_type VARCHAR(50) NOT NULL,  -- 'weekly', 'monthly', 'correlations'
    data JSON NOT NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_type (user_id, analysis_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 洞察记录表
CREATE TABLE IF NOT EXISTS insights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    insight_type VARCHAR(50) NOT NULL,  -- 'positive', 'warning', 'tip'
    title VARCHAR(200) NOT NULL,
    description TEXT NOT NULL,
    confidence_score DECIMAL(3,2),  -- 可信度
    related_metrics JSON,  # 相关指标
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_read (user_id, is_read)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 插入测试用户
INSERT INTO users (id, name, email, height, target_weight, target_body_fat, target_muscle_mass, 
                   daily_calorie_target, daily_protein_target, daily_carbs_target, daily_fat_target)
VALUES (1, 'Léa', 'lea@example.com', 165.0, 55.0, 20.0, 23.0, 2000, 90, 250, 65);

-- 测试数据
INSERT INTO daily_metrics 
(user_id, date, weight, body_fat, muscle_mass, water_content, sleep_duration, sleep_quality,
 morning_energy, midday_energy, evening_energy, avg_energy, calories, carbs, protein, fat, fiber,
 training_load, recovery_score, fatigue_accumulation, readiness_score, stress_level, doms, recovery_feel)
VALUES 
(1, '2026-03-15', 55.2, 22.5, 22.0, 55.0, 8.0, 7, 7, 6, 5, 6.0, 1850, 220.0, 85.0, 60.0, 25.0,
 380, 8.1, 5.2, 7.4, 5, 3, 8),
(1, '2026-03-14', 55.3, 22.6, 21.9, 54.8, 7.5, 6, 6, 5, 4, 5.0, 1920, 235.0, 80.0, 65.0, 22.0,
 420, 7.2, 5.8, 6.7, 6, 4, 7),
(1, '2026-03-13', 55.4, 22.7, 21.9, 55.0, 8.2, 8, 8, 7, 7, 7.3, 1750, 195.0, 75.0, 55.0, 28.0,
 0, 9.0, 2.5, 9.2, 4, 1, 9),
(1, '2026-03-12', 55.5, 22.8, 21.8, 54.5, 7.8, 8, 7, 6, 6, 6.3, 2100, 250.0, 85.0, 70.0, 20.0,
 450, 7.8, 6.2, 7.1, 5, 3, 8),
(1, '2026-03-11', 55.6, 22.9, 21.8, 55.2, 7.2, 6, 8, 7, 8, 7.7, 1800, 210.0, 78.0, 58.0, 24.0,
 380, 7.5, 5.5, 7.0, 6, 3, 7);

-- 查询示例：你最近的恢复评分趋势
SELECT date, recovery_score, readiness_score, training_load 
FROM daily_metrics 
WHERE user_id = 1 
ORDER BY date DESC 
LIMIT 7;

-- 查询示例：计算相关性（简化版）
SELECT 
    AVG(sleep_duration) as avg_sleep,
    AVG(avg_energy) as avg_energy,
    AVG(recovery_score) as avg_recovery
FROM daily_metrics 
WHERE user_id = 1 AND date >= DATE_SUB(CURDATE(), INTERVAL 14 DAY);

-- 添加训练类型字段到每日指标表
ALTER TABLE daily_metrics ADD COLUMN training_types JSON AFTER water_content;

-- 添加恢复活动字段到每日指标表（简化，避免关联表复杂性）
ALTER TABLE daily_metrics ADD COLUMN recovery_activities JSON AFTER recovery_feel;

-- 添加训练时长和RPE字段（如不存在）
ALTER TABLE daily_metrics ADD COLUMN IF NOT EXISTS training_duration INT AFTER fiber;
ALTER TABLE daily_metrics ADD COLUMN IF NOT EXISTS training_rpe INT AFTER training_duration;