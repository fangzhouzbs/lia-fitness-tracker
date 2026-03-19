# 华为云服务器部署指南
## Lea Fitness 项目 - 2026-03-19

## ⚠️ 重要前提
- **服务器IP**: `122.36.36.178` (请确认IP是否正确)
- **服务端口**: `6868`
- **部署时间**: 建议在23:00-06:00之间操作，避免影响服务

---

## 📋 环境检查清单

### 1. 服务器连接方式确认
```bash
# 方法A：通过华为云控制台Web终端
# 登录华为云控制台 -> ECS -> 找到实例 -> 远程登录 -> VNC登录

# 方法B：SSH连接（如果网络连通）
ssh root@122.36.36.178 -p 22
# 如果默认端口不通，尝试华为云提供的其他端口

# 方法C：CloudShell（华为云提供的Web Shell）
```

### 2. 环境依赖检查
```bash
# 1. 检查Python版本
python3 --version  # 需要 Python 3.8+

# 2. 检查MySQL
mysql --version

# 3. 检查Git
git --version

# 4. 检查pip
pip3 --version

# 5. 检查端口占用
netstat -tlnp | grep 6868
```

### 3. 数据库状态检查
```bash
mysql -u lia_user -p -e "SHOW DATABASES;"
# 密码: lea_fitness（根据重要参数.txt）

mysql -u lia_user -p lea_fitness -e "SHOW TABLES;"
```

---

## 🚀 一键部署脚本

### 脚本：`deploy.sh`
```bash
#!/bin/bash
# ============================================
# Lea Fitness 华为云自动部署脚本
# 版本：2026-03-19
# ============================================

set -e  # 遇到错误立即退出

echo "🔍 检查环境..."
# 1. 检查必要软件
if [ ! -x "$(command -v python3)" ]; then
    echo "❌ Python3 未安装，请先安装 Python3"
    exit 1
fi

if [ ! -x "$(command -v git)" ]; then
    echo "❌ Git 未安装，请先安装 Git"
    exit 1
fi

if [ ! -x "$(command -v mysql)" ]; then
    echo "❌ MySQL 未安装，请先安装 MySQL"
    exit 1
fi

# 2. 确定项目目录
PROJECT_DIR="/var/www/lea-fitness"
if [ ! -d "$PROJECT_DIR" ]; then
    echo "📁 创建项目目录: $PROJECT_DIR"
    mkdir -p $PROJECT_DIR
    cd $PROJECT_DIR
    git clone https://github.com/fangzhouzbs/lia-fitness-tracker.git .
else
    echo "📁 进入现有项目目录: $PROJECT_DIR"
    cd $PROJECT_DIR
fi

# 3. 拉取最新代码
echo "🔄 拉取最新代码..."
git fetch origin
git reset --hard origin/main

# 4. 更新数据库
echo "🗄️  更新数据库..."
if mysql -u lia_user -plea_fitness -e "USE lea_fitness;" >/dev/null 2>&1; then
    # 检查是否需要更新表结构
    if ! mysql -u lia_user -plea_fitness lea_fitness -e "SHOW COLUMNS FROM daily_metrics LIKE 'training_types';" | grep -q training_types; then
        echo "📊 添加新字段到 daily_metrics 表..."
        mysql -u lia_user -plea_fitness lea_fitness <<EOF
ALTER TABLE daily_metrics ADD COLUMN training_types JSON AFTER water_content;
ALTER TABLE daily_metrics ADD COLUMN recovery_activities JSON AFTER recovery_feel;
EOF
        echo "✅ 数据库表结构更新完成"
    else
        echo "✅ 数据库表结构已是最新"
    fi
else
    echo "⚠️  数据库连接失败，跳过数据库更新"
fi

# 5. 安装Python依赖
echo "🐍 安装Python依赖..."
cd backend
if [ -f "requirements.txt" ]; then
    pip3 install -r requirements.txt
else
    echo "📄 创建 requirements.txt..."
    echo "fastapi==0.104.1" > requirements.txt
    echo "uvicorn[standard]==0.24.0" >> requirements.txt
    echo "mysql-connector-python==8.1.0" >> requirements.txt
    echo "pydantic==2.4.2" >> requirements.txt
    pip3 install -r requirements.txt
fi

# 6. 停止旧进程
echo "🛑 停止旧服务..."
pkill -f "python.*main\.py" || true
sleep 2

# 7. 启动新服务
echo "🚀 启动新服务..."
nohup python3 main.py > /var/log/lea-fitness.log 2>&1 &
echo "📋 后台进程ID: $!"

# 8. 健康检查
echo "🏥 等待服务启动..."
sleep 5
if curl -s http://localhost:6868/health > /dev/null; then
    echo "✅ 服务启动成功！"
    echo "🌐 服务地址: http://$(hostname -I | awk '{print $1}'):6868"
    echo "📄 日志文件: /var/log/lea-fitness.log"
else
    echo "❌ 服务启动失败，请检查日志"
    exit 1
fi

echo "🎉 部署完成！"
```

### 脚本使用方法
```bash
# 1. 将脚本保存到服务器
vi /tmp/deploy.sh
chmod +x /tmp/deploy.sh

# 2. 执行部署
sudo /tmp/deploy.sh

# 3. 查看服务状态
tail -f /var/log/lea-fitness.log
```

---

## 📝 手动部署步骤

如果一键脚本失败，请按以下步骤操作：

### 第1步：登录服务器
```bash
# 通过华为云控制台Web终端登录
# 或使用SSH
ssh root@122.36.36.178
```

### 第2步：获取代码
```bash
# 如果已有代码目录
cd /var/www/lea-fitness
git pull origin main

# 如果是第一次部署
cd /var/www
git clone https://github.com/fangzhouzbs/lia-fitness-tracker.git lea-fitness
cd lea-fitness
```

### 第3步：更新数据库
```bash
# 登录MySQL
mysql -u lia_user -plea_fitness lea_fitness

# 执行SQL语句
ALTER TABLE daily_metrics ADD COLUMN training_types JSON AFTER water_content;
ALTER TABLE daily_metrics ADD COLUMN recovery_activities JSON AFTER recovery_feel;
quit;
```

### 第4步：安装依赖
```bash
cd /var/www/lea-fitness/backend
pip3 install -r requirements.txt
# 如果没有requirements.txt，手动安装
pip3 install fastapi uvicorn mysql-connector-python pydantic
```

### 第5步：启动服务
```bash
# 停止旧进程
pkill -f "python.*main\.py" || true

# 启动新进程
cd /var/www/lea-fitness/backend
nohup python3 main.py > /var/log/lea-fitness.log 2>&1 &

# 检查进程
ps aux | grep "python.*main\.py"
```

### 第6步：验证服务
```bash
# 检查端口监听
netstat -tlnp | grep 6868

# 测试健康检查
curl http://localhost:6868/health

# 测试API
curl http://localhost:6868/
```

---

## 🔧 故障排除

### 问题1：端口6868被占用
```bash
# 查找占用进程
lsof -i :6868

# 如果是旧服务，停止它
pkill -f "python.*main\.py"

# 如果其他进程占用，修改端口或停止该进程
```

### 问题2：MySQL连接失败
```bash
# 1. 检查MySQL服务状态
systemctl status mysql

# 2. 检查用户权限
mysql -u root -p
GRANT ALL PRIVILEGES ON lea_fitness.* TO 'lia_user'@'localhost';
FLUSH PRIVILEGES;
quit;

# 3. 创建数据库（如果需要）
mysql -u root -p
CREATE DATABASE IF NOT EXISTS lea_fitness CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
quit;
```

### 问题3：Python模块缺失
```bash
# 安装缺少的模块
pip3 install fastapi uvicorn mysql-connector-python pydantic

# 如果pip不可用
apt-get update && apt-get install python3-pip
```

### 问题4：git拉取失败
```bash
# 1. 检查网络
ping github.com

# 2. 如果GitHub不可访问，使用备份方式
# 方法A：从华为云OBS下载
# 方法B：本地打包上传
```

### 问题5：前端API调用失败
```bash
# 检查前端文件的API地址是否正确
# 文件路径：/var/www/lea-fitness/frontend/daily-log.html
# 搜索 "122.36.36.178:6868" 确认地址正确
```

---

## 📊 部署验证

### 第1层：服务健康检查
```bash
# API健康检查
curl -s http://122.36.36.178:6868/health | jq .

# 预期输出：
# {
#   "status": "healthy",
#   "database": "connected"
# }
```

### 第2层：前端访问测试
1. 浏览器访问：`http://122.36.36.178:6868`（后端API）
2. 浏览器访问：`http://122.36.36.178:6868/frontend/daily-log.html`

### 第3层：功能测试
```bash
# 测试数据保存
curl -X POST http://122.36.36.178:6868/api/daily-log \
  -H "Content-Type: application/json" \
  -d '{"user_id": 1, "sleep": {"date": "2026-03-19", ...}}'

# 测试数据查询
curl http://122.36.36.178:6868/api/daily-log/1/2026-03-19
```

### 第4层：数据库验证
```bash
mysql -u lia_user -plea_fitness lea_fitness -e "SELECT date, training_load FROM daily_metrics ORDER BY date DESC LIMIT 5;"
```

---

## 🔒 安全配置建议

### 防火墙配置
```bash
# 开放6868端口
ufw allow 6868/tcp

# 限制访问IP（仅允许特定网段）
ufw allow from 0.0.0.0/0 to any port 6868
```

### 进程守护
```bash
# 使用systemd服务（推荐）
cat > /etc/systemd/system/lea-fitness.service <<EOF
[Unit]
Description=Lea Fitness API Service
After=network.target mysql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/lea-fitness/backend
ExecStart=/usr/bin/python3 main.py
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable lea-fitness.service
systemctl start lea-fitness.service
```

### Nginx反向代理（可选）
```nginx
server {
    listen 80;
    server_name fitness.yourdomain.com;
    
    location / {
        proxy_pass http://localhost:6868;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
    
    location /frontend/ {
        alias /var/www/lea-fitness/frontend/;
    }
}
```

---

## 📱 监控与维护

### 日志查看
```bash
# 实时日志
tail -f /var/log/lea-fitness.log

# 错误日志过滤
grep -i error /var/log/lea-fitness.log

# API请求统计
grep "POST /api/daily-log" /var/log/lea-fitness.log | wc -l
```

### 性能监控
```bash
# 内存使用
ps aux | grep "python.*main\.py"

# 网络连接
netstat -an | grep 6868
```

### 自动重启（cron）
```bash
# 每天凌晨检查服务
echo "0 3 * * * /usr/bin/curl -s http://localhost:6868/health || systemctl restart lea-fitness" | crontab -
```

---

## 📞 紧急联系方式

如果遇到问题无法解决：

1. **查看日志**：`/var/log/lea-fitness.log`
2. **检查网络**：`ping github.com`
3. **回滚操作**：`git reset --hard HEAD~1`
4. **联系开发者**：通过飞书群联系

---

## 📅 更新记录

| 时间 | 版本 | 更新内容 |
|------|------|----------|
| 2026-03-19 | v1.0 | 初始部署指南创建 |
| 2026-03-19 | v1.1 | 添加数据库更新步骤 |
| 2026-03-19 | v1.2 | 添加故障排除和验证步骤 |

---

✅ **完成部署后请回复确认，并分享以下信息**：
- 服务访问地址
- 数据库状态
- 遇到的任何问题