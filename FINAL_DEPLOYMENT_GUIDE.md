# Lea Fitness V2 最终部署指南
## 在华为云服务器121.36.36.178上手动部署

### 🎯 部署目标
- **服务器**: 121.36.36.178
- **项目路径**: `/var/www/lea-fitness-v2/`
- **前端端口**: 7878  
- **后端端口**: 8050
- **数据库**: 现有MySQL服务器 (V2实例: lea_fitness_v2)

### 🚀 立即开始部署（逐步执行）

#### 第一步：登录服务器
```bash
ssh root@121.36.36.178
```

#### 第二步：创建新数据库实例
```sql
# 登录MySQL
mysql -u root -p

# 执行以下SQL命令
CREATE DATABASE IF NOT EXISTS lea_fitness_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
GRANT ALL PRIVILEGES ON lea_fitness_v2.* TO 'lia_user'@'%';
FLUSH PRIVILEGES;
EXIT;
```

#### 第三步：创建项目目录
```bash
# 创建项目目录
mkdir -p /var/www/lea-fitness-v2
cd /var/www/lea-fitness-v2
```

#### 第四步：上传项目文件（三选一）

**方法A：如果本地有项目代码**
```bash
# 在开发机上执行压缩
tar -czf lea-fitness-v2.tar.gz /path/to/your/lea-fitness/

# 上传到服务器
scp lea-fitness-v2.tar.gz root@121.36.36.178:/var/www/lea-fitness-v2/

# 在服务器上解压
cd /var/www/lea-fitness-v2
tar -xzf lea-fitness-v2.tar.gz && rm lea-fitness-v2.tar.gz
```

**方法B：如果服务器有git访问**
```bash
cd /var/www/lea-fitness-v2
git clone <repository-url> .
```

**方法C：手动上传（最可靠）**
将项目文件夹通过SFTP上传到 `/var/www/lea-fitness-v2/`

#### 第五步：配置环境变量
```bash
cd /var/www/lea-fitness-v2
cat > .env << 'EOF'
NODE_ENV=production
PORT=8050
DATABASE_URL=mysql://lia_user:lea_fitness@localhost:3306/lea_fitness_v2
CLIENT_URL=http://121.36.36.178:7878
JWT_SECRET=lea-fitness-v2-jwt-secret-key-20240328
EOF
```

#### 第六步：安装Docker环境
```bash
# 安装Docker（如未安装）
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# 安装Docker Compose
apt update && apt install -y docker-compose
```

#### 第七步：使用Docker启动服务
```bash
# 进入docker目录
cd /var/www/lea-fitness-v2/docker

# 停止可能存在的旧服务
docker-compose down 2>/dev/null || true

# 启动新服务
docker-compose up -d

# 等待服务启动（重要！）
sleep 30
```

#### 第八步：初始化数据库
```bash
# 进入项目根目录
cd /var/www/lea-fitness-v2

# 1. 生成Prisma客户端
docker exec lea-fitness-v2-server npx prisma generate

# 2. 应用数据库迁移
docker exec lea-fitness-v2-server npx prisma db push

# 3. 创建种子数据
docker exec lea-fitness-v2-server npm run db:seed
```

#### 第九步：验证部署
```bash
# 检查服务状态
docker ps
# 应该看到3个容器运行：lea-fitness-v2-server, lea-fitness-v2-client, nginx

# 检查端口监听
netstat -tlnp | grep -E '7878|8050'

# 测试后端健康检查
curl http://localhost:8050/health
# 应该返回：{"status":"healthy",...}

# 测试前端访问
curl http://localhost:7878
# 应该返回HTML页面内容
```

### 🎉 部署完成确认

**成功标志：**
- ✅ 所有Docker容器正常运行
- ✅ 端口7878和8050可以访问
- ✅ 数据库连接正常
- ✅ 可以访问登录页面

**访问地址：**
- 🌐 **网站**: http://122.36.36.178:7878
- 🔗 **API**: http://122.36.36.178:8050
- ❤️ **健康检查**: http://122.36.36.178:8050/health

### 🔑 默认登录信息
- **用户名**: `lea`
- **密码**: `RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg=`

### 🔧 故障排除

#### 端口被占用
```bash
# 检查端口占用
netstat -tlnp | grep 7878
netstat -tlnp | grep 8050

# 如果端口被占用，停用相关服务或修改docker-compose.yml
```

#### 数据库连接失败
```bash
# 测试数据库连接
mysql -u lia_user -plea_fitness -e "USE lea_fitness_v2; SHOW TABLES;"

# 检查MySQL服务状态
systemctl status mysql
```

#### Docker容器启动失败
```bash
# 查看容器日志
docker logs lea-fitness-v2-server
docker logs lea-fitness-v2-client

# 重启容器
docker-compose down
docker-compose up -d
```

#### 权限问题
```bash
# 检查文件权限
chown -R www-data:www-data /var/www/lea-fitness-v2
chmod -R 755 /var/www/lea-fitness-v2
```

### 📊 部署验证清单

- [ ] SSH登录服务器成功
- [ ] MySQL数据库创建成功
- [ ] 项目文件上传成功
- [ ] 环境变量配置正确
- [ ] Docker服务启动正常
- [ ] 数据库初始化完成
- [ ] 端口7878和8050可以访问
- [ ] 健康检查通过
- [ ] 网站页面正常显示
- [ ] 可以成功登录系统

### 📞 紧急恢复
如果部署失败，可以快速恢复：

```bash
# 停止所有服务
cd /var/www/lea-fitness-v2/docker
docker-compose down

# 备份并重新开始
tar -czf /tmp/backup_$(date +%Y%m%d).tar.gz /var/www/lea-fitness-v2
rm -rf /var/www/lea-fitness-v2/*

# 从第一步重新开始
```

---

**部署完成后，请提供以下信息：**
- 网站访问链接
- 遇到的任何问题
- 功能测试结果

**预计访问链接：** http://122.36.36.178:7878