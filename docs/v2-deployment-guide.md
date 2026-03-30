# Lea Fitness V2 部署指南
## 华为云服务器新版本部署 - 端口 7878/8050

### 🎯 部署目标
- **项目路径**: `/var/www/lea-fitness-v2/` (避免与V1冲突)
- **前端端口**: 7878
- **后端端口**: 8050  
- **数据库端口**: 5433 (PostgreSQL)

### ✅ 前置检查
1. 确认华为云服务器上V1项目仍在运行在端口6868和8000
2. 确认端口7878、8050、5433未被占用
3. 检查磁盘空间和权限

### 🚀 一键部署脚本
```bash
#!/bin/bash
echo "=== Lea Fitness V2 部署脚本 ==="

# 1. 创建项目目录
cd /var/www
if [ -d "lea-fitness-v2" ]; then
    echo "⚠️  目录已存在，删除现有内容"
    rm -rf lea-fitness-v2
fi

echo "📁 创建项目目录..."
git clone <repository-url> lea-fitness-v2
cd lea-fitness-v2

# 2. 配置环境变量
echo "🔧 配置环境变量..."
cp .env.example .env
# 编辑 .env 文件，填入实际的数据库密码等
nano .env

# 3. 安装Docker（如未安装）
if ! command -v docker &> /dev/null; then
    echo "🐳 安装Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
fi

# 4. 启动服务
echo "🚀 启动Docker服务..."
docker-compose -f docker/docker-compose.yml up -d

# 5. 等待数据库准备
echo "⏳ 等待数据库启动..."
sleep 15

# 6. 初始化数据库
echo "🗄️  初始化数据库..."
docker exec lea-fitness-v2-server npm run db:push
docker exec lea-fitness-v2-server npm run db:seed

echo "✅ 部署完成！"
echo ""
echo "🌐 访问地址："
echo "   前端: http://服务器IP:7878"
echo "   后端API: http://服务器IP:8050"
echo "   健康检查: http://服务器IP:8050/health"
```

### 🔧 手动部署步骤
如果一键脚本失败，按以下步骤操作：

#### 1. 准备服务器环境
```bash
# 登录服务器
ssh root@服务器IP

# 更新系统
apt update && apt upgrade -y

# 安装Docker（如未安装）
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# 安装Docker Compose
apt install docker-compose -y
```

#### 2. 上传项目代码
```bash
# 创建项目目录
mkdir -p /var/www/lea-fitness-v2
cd /var/www/lea-fitness-v2

# 上传代码（可以通过git、scp等方式）
git clone <repository-url> .
# 或者 scp -r ./lea-fitness-v2/* root@服务器IP:/var/www/lea-fitness-v2/
```

#### 3. 配置环境变量
```bash
cd /var/www/lea-fitness-v2
cp .env.example .env
nano .env  # 编辑配置
```

**需要修改的配置项：**
```env
DATABASE_URL="postgresql://leafitness_v2:your-password@postgres_v2:5432/lea_fitness_v2"
JWT_SECRET="your-strong-jwt-secret-key"
CLIENT_URL="http://服务器IP:7878"
```

#### 4. 启动服务
```bash
cd /var/www/lea-fitness-v2/docker
docker-compose up -d
```

#### 5. 数据库初始化
```bash
# 等待数据库启动
sleep 20

# 应用数据库迁移
docker exec lea-fitness-v2-server npx prisma db push

# 创建种子数据
docker exec lea-fitness-v2-server npm run db:seed
```

### 🔍 部署验证
1. **检查容器状态**
```bash
docker ps
# 应该看到: lea-fitness-v2-server, lea-fitness-v2-client, postgres_v2
```

2. **端口检查**
```bash
netstat -tlnp | grep -E '7878|8050|5433'
```

3. **服务健康检查**
```bash
curl http://localhost:8050/health
curl http://localhost:7878
```

4. **功能测试**
- 访问 http://服务器IP:7878
- 使用默认账号登录: lea / 强密钥
- 测试基础功能

### ⚠️ 防火墙和安全组配置
确保华为云安全组开放以下端口：
- **7878**: HTTP (前端)
- **8050**: API (后端) 
- **22**: SSH (远程管理)

### 🔄 后续维护
#### 更新代码
```bash
cd /var/www/lea-fitness-v2
git pull
docker-compose -f docker/docker-compose.yml down
docker-compose -f docker/docker-compose.yml up -d
```

#### 查看日志
```bash
# 查看服务日志
docker logs lea-fitness-v2-server
docker logs lea-fitness-v2-client

# 查看数据库日志
docker logs postgres_v2
```

#### 备份数据
```bash
# 备份数据库
docker exec postgres_v2 pg_dump -U leafitness_v2 lea_fitness_v2 > backup.sql
```

### 📞 故障排除
- **端口冲突**: 检查端口是否被占用，修改docker-compose.yml
- **数据库连接失败**: 检查.env中的数据库配置
- **权限问题**: 确保目录权限正确 (chown -R www-data:www-data /var/www/lea-fitness-v2)
- **内存不足**: 增加服务器配置或优化应用

---

**部署完成后请关闭并删除此文档，避免泄露服务器信息**