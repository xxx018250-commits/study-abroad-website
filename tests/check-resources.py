#!/usr/bin/env python3
"""Task 14 验收：检查所有页面引用的本地资源是否存在（js/css/img/json/banner），模拟资源加载无 404。"""
import json, os, re, glob, sys

root = "."
errors = []
pages = [f for f in glob.glob("*.html")]
for p in pages:
    html = open(p, encoding="utf-8").read()
    # 静态资源引用
    for m in re.findall(r'(?:src|href)="((?!http|#|mailto:)[^"]+)"', html):
        path = m.split("?")[0].split("#")[0]
        if path.startswith("data:") or path.startswith("javascript:") or path.startswith("${"):
            continue
        if not os.path.exists(os.path.join(root, path)):
            errors.append(f"{p}: 缺失资源 {path}")
    # 脚本内模板字符串中的图片引用（如 ${s.image}）
    for m in re.findall(r'images/[A-Za-z0-9_\-/.]+', html):
        if not os.path.exists(os.path.join(root, m)):
            errors.append(f"{p}: 缺失 {m}")

# banner 检查（首页已改为全屏 WebGL 动画背景，不再强制引用 banner-home.svg，文件存在即可）
if not os.path.exists(os.path.join(root, "images/banner/banner-home.svg")):
    errors.append("缺失 images/banner/banner-home.svg")
if "banner-ielts.svg" not in open("ielts.html", encoding="utf-8").read():
    errors.append("ielts.html: 未引用 banner-ielts.svg")

if errors:
    print("\n".join(errors)); sys.exit(1)
print(f"资源完整性检查通过: {len(pages)} 页, 无缺失资源")
