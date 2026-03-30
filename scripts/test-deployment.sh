#!/bin/bash
# 部署后快速测试脚本

echo "🚀 Lea Fitness V2 部署测试脚本"
echo "=================================="

SERVER_IP="122.36.36.178"

# 测试后端健康检查
echo "1. 测试后端健康检查..."
if curl -s --connect-timeout 10 http://$SERVER_IP:8050/health | grep -q "healthy"; then
    echo "✅ 后端服务正常"
else
    echo "❌ 后端服务异常"
fi

# 测试前端访问
echo "2. 测试前端页面..."
if curl -s --connect-timeout 10 http://$SERVER_IP:7878 | grep -q "Lea Fitness"; then
    echo "✅ 前端页面正常"
else
    echo "❌ 前端页面异常"
fi

# 测试登录API
echo "3. 测试登录功能..."
LOGIN_RESPONSE=$(curl -s --connect-timeout 10 -X POST http://$SERVER_IP:8050/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"lea","password":"RE7VXp1Qms/NCpo6Go36lgNk6hWMI1yubfiHD5UwoTg="}' \
  -w "%{http_code}")

if [[ "$LOGIN_RESPONSE" == *"200"* && "$LOGIN_RESPONSE" == *"accessToken"* ]]; then
    echo "✅ 登录功能正常"
else
    echo "❌ 登录功能异常"
    echo "响应: $LOGIN_RESPONSE"
fi

# 总结
echo ""
echo "📊 部署测试完成"
echo "访问地址: http://$SERVER_IP:7878"
echo "管理员请联系服务器管理员执行完整部署流程"