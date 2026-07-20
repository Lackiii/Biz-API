# -*- coding: utf-8 -*-
import zipfile
import xml.etree.ElementTree as ET
import sys

sys.stdout.reconfigure(encoding="utf-8")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
path = r"f:\药明生物iOffice项目-MVP部工作说明.docx"
with zipfile.ZipFile(path) as z:
    root = ET.fromstring(z.read("word/document.xml"))
body = root.find(f".//{W}body")
for i, child in enumerate(body):
    tag = child.tag.split("}")[-1]
    if tag == "p":
        t = "".join(x.text or "" for x in child.iter(f"{W}t"))
        if t.strip():
            print(f"{i:3} p | {t[:100]}")
    elif tag == "tbl":
        rows = child.findall(f".//{W}tr")
        print(f"{i:3} tbl | {len(rows)} rows")
        for ri, tr in enumerate(rows[:2]):
            cells = [
                "".join(x.text or "" for x in tc.iter(f"{W}t"))
                for tc in tr.findall(f"{W}tc")
            ]
            preview = cells[0][:50] if cells else ""
            print(f"      r{ri}: {preview}")
