#!/bin/bash
# Lea Fitness V2 自动化部署脚本 for 华为云服务器
# 目标：部署到122.36.36.178，端口7878/8050，使用现有MySQL数据库

set -e
echo "🚀 Lea Fitness V2 服务器自动化部署开始..."
echo "=========================================="

# 服务器信息
SERVER_IP="122.36.36.178"
SERVER_USER="root"
PROJECT_DIR="/var/www/lea-fitness-v2"

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log_info() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查SSH连接
check_ssh() {
    log_info "检查SSH连接..."
    if ssh -o ConnectTimeout=5 $SERVER_USER@$SERVER_IP "echo 'SSH连接成功'"; then
        log_info "SSH连接测试成功"
    else
        log_error "SSH连接失败，请检查服务器连接信息"
        exit 1
    fi
}

# 在服务器上创建新数据库
deploy_create_database() {
    log_info "在MySQL服务器上创建新数据库 lea_fitness_v2..."
    ssh $SERVER_USER@$SERVER_IP << 'EOF'
mysql -u root -p << MYSQL_SCRIPT
CREATE DATABASE IF NOT EXISTS lea_fitness_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user'@'%';
FLUSH PRIVILEGES;
MYSQL_SCRIPT
EOF
    
    # 验证数据库创建
    ssh $SERVER_USER@$SERVER_IP "mysql -u lia_user -plea_fitness -e 'USE lea_fitness_v2; SHOW TABLES;'"
    log_info "数据库创建完成"
}

# 上传项目文件
deploy_upload_files() {
    log_info "上传项目文件到服务器..."
    
    # 先清理服务器目录
    ssh $SERVER_USER@$SERVER_IP "
        if [ -d '$PROJECT_DIR' ]; then
            echo '备份现有目录...'
            BACKUP_DIR='${PROJECT_DIR}_backup_$(date +%Y%m%d_%H%M%S)'
            mv '$PROJECT_DIR' "\$BACKUP_DIR"
        fi
        mkdir -p '$PROJECT_DIR'
    "
    
    # 打包本地文件并上传
    tar -czf ./lea-fitness-v2.tar.gz ./
    scp ./lea-fitness-v2.tar.gz $SERVER_USER@$SERVER_IP:$PROJECT_DIR/
    rm ./lea-fitness-v2.tar.gz
    
    # 在服务器上解压
    ssh $SERVER_USER@$SERVER_IP "
        cd '$PROJECT_DIR' && tar -xzf lea-fitness-v2.tar.gz && rm lea-fitness-v2.tar.gz
        echo '文件上传完成，文件数：' \$(find . -type f | wc -l)
    "
}

# 配置环境变量
deploy_config_env() {
    log_info "配置服务器环境变量..."
    
    cat > /tmp/.env.production << EOF
NODE_ENV=production
PORT=8050
DATABASE_URL=mysql://lia_user:lea_fitness@localhost:3306/lea_fitness_v2
CLIENT_URL=http://$SERVER_IP:7878
JWT_SECRET=lea-fitness-v2-jwt-secret-key-$(date +%s)
EOF
    
    scp /tmp/.env.production $SERVER_USER@$SERVER_IP:$PROJECT_DIR/.env
    rm /tmp/.env.production
    
    log_info "环境变量配置完成"
}

# 安装Docker和启动服务
deploy_docker_services() {
    log_info "检查并安装Docker环境..."
    
    ssh $SERVER_USER@$SERVER_IP "
        # 检查Docker是否已安装
        if ! command -v docker &> /dev/null; then
            log_warn 'Docker未安装，开始安装...'
            curl -fsSL https://get.docker.com -o get-docker.sh
            sh get-docker.sh
        fi
        
        # 检查Docker Compose
        if ! command -v docker-compose &> /dev/null; then
            apt update && apt install -y docker-compose
        fi
    "
    
    log_info "启动Docker服务..."
    
    # 使用Docker Compose启动服务
    ssh $SERVER_USER@$SERVER_IP "
        cd '$PROJECT_DIR/docker'
        docker-compose down 2>/dev/null || true
        docker-compose up -d
    "
    
    log_info "等待服务启动..."
    sleep 30
}

# 初始化数据库
deploy_init_database() {
    log_info "初始化数据库..."
    
    # 安装项目依赖
    ssh $SERVER_USER@$SERVER_IP "
        cd '$PROJECT_DIR/server'
        if [ -f 'package.json' ]; then
            npm install
        fi
    "
    
    # 运行数据库迁移
    ssh $SERVER_USER@$SERVER_IP "
        cd '$PROJECT_DIR'
        docker exec lea-fitness-v2-server npx prisma generate
        docker exec lea-fitness-v2-server npx prisma db push
    "
    
    # 创建种子数据
    ssh $SERVER_USER@$SERVER_IP "
        cd '$PROJECT_DIR'
        docker exec lea-fitness-v2-server npm run db:seed
    "
    
    log_info "数据库初始化完成"
}

# 验证部署
deploy_verify() {
    log_info "验证部署结果..."
    
    # 检查服务状态
    ssh $SERVER_USER@$SERVER_IP "
        echo '服务状态：'
        docker ps --format 'table {{.Names}}\t{{.Status}}' | grep lea-fitness
        echo ''
        echo '端口监听：'
        netstat -tlnp | grep -E '7878|8050'
    "
    
    # 健康检查
    log_info "执行健康检查..."
    if curl -s --connect-timeout 10 http://$SERVER_IP:8050/health > /dev/null; then
        log_info "✅ 后端服务健康检查通过"
    else
        log_error "❌ 后端服务健康检查失败"
    fi
    
    if curl -s --connect-timeout 10 http://$SERVER_IP:7878 > /dev/null; then
        log_info "✅ 前端服务健康检查通过"
    else
        log_warn "⚠️  前端服务访问异常，请检查日志"
    fi
    
    echo ""
    echo "🎉 部署完成！"
    echo ""
    echo "🌐 访问地址："
    echo "   前端网站: http://$SERVER_IP:7878"
    echo "   后端API: http://$SERVER_IP:8050"
    echo ""
    echo "🔑 默认登录信息："
    echo "   用户名: lea"
    echo "   密码: RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg="
    echo ""
    echo "📝 日志查看："
    echo "   ssh $SERVER_USER@$SERVER_IP"
    echo "   docker logs lea-fitness-v2-server"
    echo "   docker logs lea-fitness-v2-client"
}

# 主部署流程
main() {
    log_info "开始Lea Fitness V2自动化部署"
    
    # 1. 检查SSH连接
    check_ssh
    
    # 2. 创建数据库
    deploy_create_database
    
    # 3. 上传文件
    deploy_upload_files
    
    # 4. 配置环境
    deploy_config_env
    
    # 5. 启动Docker服务
    deploy_docker_services
    
    # 6. 初始化数据库
    deploy_init_database
    
    # 7. 验证部署
    deploy_verify
    
    log_info "🚀 部署流程全部完成！"
}

# 执行部署
main

# 错误处理
trap 'log_error "部署过程中断，请检查错误信息"; exit 1' ERR