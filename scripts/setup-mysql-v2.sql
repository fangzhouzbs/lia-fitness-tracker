-- Lea Fitness V2 数据库初始化脚本
-- 创建新的数据库实例，避免与V1冲突

-- 1. 创建新数据库
CREATE DATABASE IF NOT EXISTS lea_fitness_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 2. 为新数据库创建专用用户（可选，或使用现有lia_user）
-- CREATE USER 'lia_user_v2'@'%' IDENTIFIED BY 'your-new-password';

-- 3. 创建用户并授权给新数据库
-- GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user_v2'@'%';

-- 或使用现有用户，授予新数据库权限
GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user'@'%';

-- 4. 刷新权限
FLUSH PRIVILEGES;

-- 5. 切换到新数据库
USE lea_fitness_v2;

-- 6. 验证连接
-- show databases; -- 确认数据库已创建
-- show grants for 'lia_user'@'%'; -- 确认权限正确