# -*- coding: utf-8 -*-
"""Update 药明生物iOffice项目-MVP部工作说明.docx — frontend-only red sections."""
import shutil
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

DOCX_PATH = Path(r"f:\药明生物iOffice项目-MVP部工作说明.docx")
BACKUP_PATH = DOCX_PATH.with_suffix(".docx.bak")
W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"

FRONTEND_REQS = """【前端实现说明】（基于 Biz-API-Demo 钉钉小程序，后端接口由后端团队实现）

总体方案：钉钉小程序原生开发（JS + AXML + ACSS），移动端承担送样确认、扫码签收、Gemba 现场记录与整改跟踪；PC 端样品填单由 Web/low-code 承担。通信：dd.httpRequest + JWT（dd.getAuthCode 免密登录）。

REQS-1 样品交接 — 页面映射与进度
• 1.1 填单：PC Web（后端）；小程序 page/sample/pages/create 联调参考 — UI 已完成(mock)，待对接部门/姓名自动带入、WBP 校验
• 1.2 附件：create/send/receive/detail — dd.chooseImage 已完成，待 dd.uploadFile
• 1.3 查找：list(我的/本部门)、detail — UI+mock 完成，待 API
• 1.4/6.1 PDF：detail 导出按钮占位，待后端 PDF + dd.downloadFile
• 2.1 送样：send 页 — UI+mock 完成
• 2.2–2.3 签收：receive 页 dd.scan — UI+mock 完成
• 3.x 修订：detail 修订区 + chooseContact 审核人 — UI+mock 完成
• 4 权限：list Tab 切换 — 待多部门接口
• 7 日志：待增 detail 流程时间轴

REQS-2 Gemba — 页面映射与进度
• initiate/onsite/tracking/end/my-tasks/list/detail 共 8 页 UI 框架已完成(mock)
• 待完成：uploadFile、整改前后照片对比、Owner 转接强制原因弹窗、统计看板 API、PDF 导出
• PowerBI/消息推送/SLA 催办：后端实现，前端仅展示状态

工程：page/sample/(6页)、page/gemba/(8页)、util/*/api.js 已封装 REST，待 mock 切换。"""

FRONTEND_PLAN = """【前端实施计划】2026年7月—11月

| 阶段 | 时间 | 人天 | 工作内容 |
| 需求与原型 | 7月1–2周 | 5 | URS/流程图研读；表单字段对齐；跑通 mock 演示 |
| 框架认证 | 7月3–4周 | 8 | getAuthCode 登录；request 封装；域名白名单 |
| 送样联调 | 8月 | 15 | 6页 API 联调；uploadFile；扫码签收；修订审核；时间轴 |
| Gemba联调 | 9月 | 15 | 8页 API 联调；照片对比；转接/Escalate UI |
| 测试UAT | 10月 | 10 | 真机测试；缺陷修复；移动端用户手册 |
| 上线 | 11月 | 5 | 小程序提审发布；2周现场支持 |

交付：小程序源码、联调说明、移动端操作手册。"""

FRONTEND_TEAM_TITLE = "3.4 项目实施人员及角色要求"
FRONTEND_TEAM_BODY = (
    "本项目前端由 1 名钉钉小程序工程师负责（样品交接 + Gemba 全部页面、dd API 集成、"
    "后端联调、提审发布）。配合：产品经理1人、后端工程师1人、测试工程师1人。"
    "前端人员须具备钉钉小程序原生开发及 REST 联调经验。"
)

FRONTEND_SUPPLIER = (
    "供应商前端须具备钉钉小程序/微应用开发、dd.getAuthCode 免密登录及 iOffice 客户端集成经验。"
)

FRONTEND_PLATFORM = """3.5 系统应用平台（前端）

应用设备：钉钉 PC 端（工作台/H5 填单）+ 移动端（钉钉 APP 内小程序）
操作系统：Windows 10+ / iOS 14+ / Android 8+
应用平台：钉钉/iOffice 开发平台 — 钉钉小程序（Biz-API-Demo）
技术栈：JavaScript、AXML、ACSS、dd 原生 API
运行要求：钉钉客户端 ≥ 6.5"""

FRONTEND_DATA = """数据需求（前端上线准备）

一、Content Preparation：小程序 appId；request/uploadFile 合法域名；工作台入口与可见范围；枚举值(样品状态/包装/存储/Gemba分类)；纸质表单字段对照；各角色测试账号。
二、Data Preparation（前端消费）：组织架构/部门列表；人员主数据(userid/姓名/部门)；Gemba 模板；WBP 项目号规则。由后端 API 提供，联调环境提前灌入。"""

FRONTEND_HIST = (
    "历史数据处理（前端）：新建系统，无历史数据迁移界面；"
    "list/detail 仅展示系统内新单据；批量导入非 MVP 前端范围。"
)


def para_text(p):
    return "".join(t.text or "" for r in p.iter(f"{W}r") for t in [r.find(f"{W}t")] if t is not None)


def set_para_text(p, text):
    for r in list(p.findall(f"{W}r")):
        p.remove(r)
    r = ET.SubElement(p, f"{W}r")
    t = ET.SubElement(r, f"{W}t")
    t.text = text


def make_p(text):
    p = ET.Element(f"{W}p")
    set_para_text(p, text)
    return p


def insert_after(body, ref, text, offset=1):
    idx = list(body).index(ref) + offset
    for i, line in enumerate(text.split("\n")):
        body.insert(idx + i, make_p(line))


def remove_red_highlights(root):
    for rPr in root.iter(f"{W}rPr"):
        for h in list(rPr.findall(f"{W}highlight")):
            if h.get(f"{W}val") == "red":
                rPr.remove(h)


def find_para(body, predicate):
    for p in body.findall(f"{W}p"):
        if predicate(para_text(p)):
            return p
    return None


def remove_next_paras(body, ref, count):
    idx = list(body).index(ref)
    removed = 0
    while removed < count:
        nxt = list(body)[idx + 1]
        if nxt.tag != f"{W}p":
            break
        body.remove(nxt)
        removed += 1


shutil.copy2(DOCX_PATH, BACKUP_PATH)
with zipfile.ZipFile(DOCX_PATH, "r") as z:
    xml_bytes = z.read("word/document.xml")
    other = {n: z.read(n) for n in z.namelist() if n != "word/document.xml"}

root = ET.fromstring(xml_bytes)
body = root.find(f".//{W}body")
remove_red_highlights(root)
changes = []

# Fix application scope table: align Chinese name with Chengdu entity
for tbl in body.findall(f"{W}tbl"):
    rows = tbl.findall(f"{W}tr")
    if not rows:
        continue
    hdr = para_text(rows[0].find(f".//{W}p") or ET.Element("x"))
    cells0 = rows[0].findall(f"{W}tc")
    if cells0 and "Legal Name" in para_text(cells0[0].find(f".//{W}p") or ET.Element("x")):
        if len(rows) > 1:
            tcs = rows[1].findall(f"{W}tc")
            if tcs:
                p = tcs[0].find(f".//{W}p")
                if p is not None:
                    set_para_text(p, "药明生物技术（成都）有限公司")
                    changes.append("应用范围-法人名称")

# 项目要求 title
p_req = find_para(body, lambda t: t.startswith("项目要求"))
if p_req:
    set_para_text(p_req, "项目要求：")
    changes.append("项目要求标题")

# Insert frontend reqs after URS table
p_urs_hdr = find_para(body, lambda t: "业务用户需求" in t)
if p_urs_hdr:
    idx = list(body).index(p_urs_hdr)
    urs_tbl = None
    for el in list(body)[idx + 1 : idx + 4]:
        if el.tag == f"{W}tbl":
            urs_tbl = el
            break
    if urs_tbl:
        insert_after(body, urs_tbl, FRONTEND_REQS)
        changes.append("前端实现说明")

# 项目实施计划
p_plan = find_para(body, lambda t: "项目实施计划（根据需求" in t)
if p_plan:
    set_para_text(p_plan, "项目实施计划（前端）：")
    insert_after(body, p_plan, FRONTEND_PLAN)
    changes.append("实施计划")

# 3.4
p_34 = find_para(body, lambda t: "3.4 项目实施人员" in t and "改一下" in t)
if p_34:
    set_para_text(p_34, FRONTEND_TEAM_TITLE)
    p_team = find_para(body, lambda t: "本项目包含业务需求分析师" in t)
    if p_team:
        set_para_text(p_team, FRONTEND_TEAM_BODY)
    changes.append("3.4")

# supplier HR -> frontend
p_hr = find_para(body, lambda t: "供应商须具备HR系统" in t)
if p_hr:
    set_para_text(p_hr, FRONTEND_SUPPLIER)
    changes.append("供应商经验")

# 3.5 block (title + 3 following lines)
p_35 = find_para(body, lambda t: t.strip().startswith("3.5 系统应用平台"))
if p_35:
    set_para_text(p_35, FRONTEND_PLATFORM.split("\n")[0])
    remove_next_paras(body, p_35, 3)
    insert_after(body, p_35, "\n".join(FRONTEND_PLATFORM.split("\n")[1:]))
    changes.append("3.5")

# 数据需求 block
p_data = find_para(body, lambda t: t.strip() == "数据需求")
if p_data:
    set_para_text(p_data, FRONTEND_DATA.split("\n")[0])
    remove_next_paras(body, p_data, 2)
    insert_after(body, p_data, "\n".join(FRONTEND_DATA.split("\n")[1:]))
    changes.append("数据需求")

# 历史数据
p_hist = find_para(body, lambda t: "历史数据处理需求" in t and "Historical" in t)
if p_hist:
    set_para_text(p_hist, FRONTEND_HIST)
    changes.append("历史数据")

new_xml = ET.tostring(root, encoding="utf-8", xml_declaration=True)
with zipfile.ZipFile(DOCX_PATH, "w", zipfile.ZIP_DEFLATED) as zout:
    for name, data in other.items():
        zout.writestr(name, data)
    zout.writestr("word/document.xml", new_xml)

print("Backup:", BACKUP_PATH)
print("Applied:", ", ".join(changes))
