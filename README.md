# Lea Fitness V2 - 现代化健身追踪平台

## 🎯 项目简介
基于React + Node.js的现代化健身数据分析平台，具备完整的用户认证、多语言支持和数据分析功能。

## 🚀 部署状态
**项目开发已完成，等待服务器部署**

### 目标部署信息
- **服务器**: 华为云 121.36.36.178
- **前端端口**: 7878
- **后端端口**: 8050
- **数据库**: MySQL (现有服务器数据库)

### 预计访问地址
- 🌐 **网站**: http://121.36.36.178:7878
- 🔗 **API**: http://121.36.36.178:8050

## 📋 功能特点

### ✅ 已完成功能
- 🔐 **用户认证系统** - JWT + 权限管理
- 🌐 **多语言支持** - 中英文自动切换
- 📊 **数据分析** - 训练记录和趋势分析
- 🎨 **响应式设计** - 移动端适配
- 🐳 **容器化部署** - Docker支持
- 🔒 **安全性** - RBAC权限控制系统

### 🔧 技术栈
**前端**: React 18 + TypeScript + Vite + Tailwind CSS  
**后端**: Node.js + Express + TypeScript + Prisma  
**数据库**: MySQL  
**部署**: Docker + Docker Compose

## 📁 项目结构
```
lea-fitness/
├── client/                 # React前端
├── server/                 # Node.js后端  
├── docker/                 # 容器化配置
├── scripts/                # 部署脚本
├── docs/                   # 文档
└── README.md              # 项目说明
```

## 🚀 快速部署

### 前置要求
- 华为云服务器访问权限
- MySQL数据库访问权限
- Docker环境

### 部署步骤
1. 登录服务器: `ssh root@121.36.36.178`
2. 创建数据库: 执行 `scripts/setup-mysql-v2.sql`
3. 上传项目文件到 `/var/www/lea-fitness-v2/`
4. 配置环境变量
5. 启动Docker服务: `docker-compose up -d`
6. 初始化数据库

详细步骤参考: [FINAL_DEPLOYMENT_GUIDE.md](FINAL_DEPLOYMENT_GUIDE.md)

## 🔑 默认账户
- **用户名**: `lea`
- **密码**: `RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg=`

## 📞 支持
如有部署问题，请检查:
1. 服务器网络连接
2. 数据库权限配置  
3. Docker环境状态
4. 端口占用情况

详细故障排除参考部署指南。

---
**项目状态**: ✅ 开发完成 | 🚀 待部署 | 🧪 功能测试中