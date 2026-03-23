#!/usr/bin/env python3
# 自动更新所有页面版本号脚本

import os
import re
import datetime

# 配置
FRONTEND_DIR = "./frontend"
CURRENT_VERSION = "v1.2.0"
CURRENT_DATE = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")

# HTML文件列表
html_files = [
    "index.html",
    "daily-log.html", 
    "analytics.html",
    "history.html",
    "insights.html",
    "settings.html",
    "energy-analysis.html",
    "sleep-analysis.html",
    "nutrition-analysis.html",
    "training-analysis.html",
    "weight-analysis.html",
    "stress-analysis.html"
]

# 版本号替换模板
version_pattern = r'版本: v\d+\.\d+\.\d+ \| 部署时间: \d{4}-\d{2}-\d{2} \d{2}:\d{2}'
version_template = f'版本: {CURRENT_VERSION} | 部署时间: {CURRENT_DATE}'

print(f"开始更新版本号: {CURRENT_VERSION}")
print(f"部署时间: {CURRENT_DATE}")

for html_file in html_files:
    file_path = os.path.join(FRONTEND_DIR, html_file)
    
    if os.path.exists(file_path):
        print(f"处理文件: {html_file}")
        
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        
        # 匹配并替换版本号
        if re.search(version_pattern, content):
            # 已有版本号，替换
            new_content = re.sub(version_pattern, version_template, content)
            print(f"  更新版本号")
        else:
            # 没有版本号，在footer中添加
            footer_pattern = r'(<!-- Footer -->\s*<div[^>]*>\s*<p[^>]*>.*?</p>)'
            new_footer = r'\1\n                <p class="text-center text-gray-400 text-xs mt-1">' + version_template + '</p>'
            
            new_content = re.sub(footer_pattern, new_footer, content, flags=re.DOTALL)
            print(f"  添加版本号")
        
        # 写回文件
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(new_content)
    else:
        print(f"文件不存在: {html_file}")

print(f"版本号更新完成！")
print(f"当前版本: {CURRENT_VERSION}")
print(f"请执行部署脚本将更新推送到服务器")