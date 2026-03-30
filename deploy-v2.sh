#!/bin/bash
# Lea Fitness V2 部署脚本

set -e

echo "🚀 Lea Fitness V2 华为云服务器部署脚本"
echo "========================================="

# 检查环境
if ! command -v docker &> /dev/null; then
    echo "❌ Docker 未安装，请先安装Docker"
    exit 1
fi

if ! command -v docker-compose &> /dev/null; then
    echo "❌ Docker Compose 未安装，请先安装Docker Compose"
    exit 1
fi

# 创建项目目录
PROJECT_DIR="/var/www/lea-fitness-v2"
if [ -d "$PROJECT_DIR" ]; then
    echo "⚠️  项目目录已存在，备份并覆盖"
    BACKUP_DIR="${PROJECT_DIR}_backup_$(date +%Y%m%d_%H%M%S)"
    mv "$PROJECT_DIR" "$BACKUP_DIR"
    echo "📦 备份到: $BACKUP_DIR"
fi

echo "📁 创建项目目录: $PROJECT_DIR"
mkdir -p "$PROJECT_DIR"

# 复制项目文件 (这里假设代码已经在当前目录)
echo "📄 复制项目文件..."
cp -r . "$PROJECT_DIR/" 2>/dev/null || echo "⏭️  当前可能是开发环境，需要手动上传代码"

cd "$PROJECT_DIR"

# 配置环境变量
if [ ! -f ".env" ]; then
    echo "🔧 创建环境配置文件..."
    cp .env.example .env
    echo ""
    echo "⚠️  请手动编辑 .env 文件，配置数据库密码等信息："
    echo "   nano $PROJECT_DIR/.env"
    echo ""
    echo "需要配置的项："
    echo "- DATABASE_URL: 数据库连接字符串"
    echo "- JWT_SECRET: JWT密钥"
    echo "- DB_PASSWORD: 数据库密码"
    echo ""
    read -p "按回车键继续（编辑完成后）..."
fi

# 启动Docker服务
echo "🐳 启动Docker服务..."
cd "$PROJECT_DIR/docker"
docker-compose down 2>/dev/null || true  # 清理旧容器
docker-compose up -d

# 等待服务启动
echo "⏳ 等待服务启动..."
sleep 30

# 初始化数据库
echo "🗄️  初始化数据库..."
if docker ps | grep -q "lea-fitness-v2-server"; then
    echo "  应用数据库迁移..."
    docker exec lea-fitness-v2-server npx prisma db push
    
    echo "  创建种子数据..."
    docker exec lea-fitness-v2-server npm run db:seed
else
    echo "⚠️  服务器容器未启动，跳过数据库初始化"
fi

# 验证部署
echo "🔍 验证部署..."
SERVER_IP=$(curl -s ifconfig.me)
echo ""
echo "🎉 部署完成！"
echo ""
echo "📊 服务状态："
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep lea-fitness

# 检查健康状态
if curl -s http://localhost:8050/health > /dev/null; then
    echo "✅ 后端服务正常 - http://localhost:8050/health"
else
    echo "❌ 后端服务异常"
fi

# 检查前端
if curl -s http://localhost:7878 > /dev/null; then
    echo "✅ 前端服务正常 - http://localhost:7878"
else
    echo "⚠️  前端服务访问异常，请检查日志"
fi

echo ""
echo "🌐 外部访问地址："
echo "   前端: http://$SERVER_IP:7878"
echo "   后端API: http://$SERVER_IP:8050"
echo ""
echo "🔑 默认登录信息："
echo "   用户名: lea"
echo "   密码: RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg="
echo ""
echo "📝 日志查看："
echo "   docker logs lea-fitness-v2-server"
echo "   docker logs lea-fitness-v2-client"
echo ""
echo "🛑 停止服务："
echo "   cd $PROJECT_DIR/docker && docker-compose down"
echo ""

read -p "按回车键查看服务日志..."
docker logs --tail=20 lea-fitness-v2-server