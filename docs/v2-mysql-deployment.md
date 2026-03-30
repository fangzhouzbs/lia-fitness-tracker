# Lea Fitness V2 MySQL 部署指南
## 使用华为云服务器现有MySQL数据库

### 🎯 部署配置
- **项目路径**: `/var/www/lea-fitness-v2/` 
- **前端端口**: 7878
- **后端端口**: 8050  
- **数据库**: 华为云现有MySQL服务器 (`122.36.36.178:3306`)
- **数据库名**: `lea_fitness_v2` (新实例，避免与V1冲突)

### ✅ 数据库准备
在部署前，先在MySQL中创建新的数据库实例：

```sql
-- 登录MySQL
mysql -u root -p

-- 执行初始化脚本
CREATE DATABASE IF NOT EXISTS lea_fitness_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user'@'%';
FLUSH PRIVILEGES;
```

### 🚀 一键部署脚本
```bash
#!/bin/bash
set -e

echo "🚀 Lea Fitness V2 (MySQL) 部署脚本"

# 前置检查
if ! command -v docker &> /dev/null; then
    echo "❌ 请先安装Docker"
    exit 1
fi

# 创建项目目录
PROJECT_DIR="/var/www/lea-fitness-v2"
if [ -d "$PROJECT_DIR" ]; then
    echo "⚠️  备份现有目录..."
    BACKUP_DIR="${PROJECT_DIR}_backup_$(date +%Y%m%d_%H%M%S)"
    mv "$PROJECT_DIR" "$BACKUP_DIR"
fi

echo "📁 创建项目目录..."
mkdir -p "$PROJECT_DIR"

# 上传代码到服务器
# scp -r ./lea-fitness-v2/* root@122.36.36.178:$PROJECT_DIR/

echo "🔧 配置环境变量..."
cat > "$PROJECT_DIR/.env" << EOF
NODE_ENV=production
PORT=8050
DATABASE_URL=mysql://lia_user:lea_fitness@localhost:3306/lea_fitness_v2
CLIENT_URL=http://localhost:7878
JWT_SECRET=your-super-secret-jwt-key-here
EOF

echo "🐳 启动Docker服务..."
cd "$PROJECT_DIR/docker"
docker-compose up -d

echo "⏳ 等待服务启动..."
sleep 20

# 初始化数据库
echo "🗄️  初始化数据库..."
docker exec lea-fitness-v2-server npx prisma db push
docker exec lea-fitness-v2-server npm run db:seed

echo "✅ 部署完成！"
echo ""
echo "🌐 访问地址："
echo "   前端: http://122.36.36.178:7878"
echo "   后端: http://122.36.36.178:8050"
```

### 🔧 手动部署步骤

#### 1. 准备数据库
```sql
-- 在现有MySQL服务器上执行
CREATE DATABASE lea_fitness_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user'@'%';
FLUSH PRIVILEGES;
```

#### 2. 部署应用
```bash
# 上传代码
scp -r ./lea-fitness-v2/* root@122.36.36.178:/var/www/lea-fitness-v2/

# 配置环境变量
ssh root@122.36.36.178
cd /var/www/lea-fitness-v2
nano .env

# 启动服务
cd docker
docker-compose up -d

# 数据库迁移
docker exec lea-fitness-v2-server npx prisma db push
docker exec lea-fitness-v2-server npm run db:seed
```

### 📊 数据库连接验证

**连接信息验证：**
```bash
# 测试数据库连接
mysql -u lia_user -plea_fitness -e "USE lea_fitness_v2; SHOW TABLES;"

# 或在容器内测试
docker exec lea-fitness-v2-server node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.$connect().then(() => {
  console.log('✅ 数据库连接成功');
  prisma.$disconnect();
}).catch(err => {
  console.error('❌ 数据库连接失败:', err);
});
"
```

### 🔒 安全注意事项

1. **数据库安全**
   - 避免数据库密码硬编码
   - 使用强JWT密钥
   - 定期备份数据库

2. **网络安全**
   - 配置防火墙，只开放必要端口 (7878, 8050)
   - 使用HTTPS加密传输
   - 定期更新安全补丁

### 📈 监控和维护

```bash
# 查看服务状态
docker ps | grep lea-fitness

# 查看日志
docker logs lea-fitness-v2-server
docker logs lea-fitness-v2-client

# 数据库备份
mysqldump -u lia_user -plea_fitness lea_fitness_v2 > backup_$(date +%Y%m%d).sql
```

### 🆘 故障排除

- **数据库连接失败**: 检查MySQL服务状态和网络连接
- **权限问题**: 确认lia_user对lea_fitness_v2数据库有权限
- **端口冲突**: 检查7878和8050端口是否被占用

---
**重要**: 部署后请修改默认密码，确保系统安全！