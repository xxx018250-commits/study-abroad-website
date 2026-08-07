#!/usr/bin/env python3
"""Task 13: 将 .raw 图片按真实格式重命名并同步 schools.json 的 image 字段。"""
import glob, os, json, shutil

ext_map = {}
for f in glob.glob("images/schools/*.raw"):
    with open(f, "rb") as fh:
        b = fh.read(8)
    ext = ".png" if b[:8] == b"\x89PNG\r\n\x1a\n" else ".jpg"
    base = os.path.basename(f)[:-4]
    shutil.move(f, f"images/schools/{base}{ext}")
    ext_map[base] = ext

with open("data/schools.json", encoding="utf-8") as fh:
    schools = json.load(fh)
for s in schools:
    ext = ext_map.get(s["id"], ".jpg")
    s["image"] = f'images/schools/{s["id"]}{ext}'
with open("data/schools.json", "w", encoding="utf-8") as fh:
    json.dump(schools, fh, ensure_ascii=False, indent=2)

print(f"renamed: {len(ext_map)} | png: {list(ext_map.values()).count('.png')} | jpg: {list(ext_map.values()).count('.jpg')}")
