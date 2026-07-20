# -*- coding: utf-8 -*-
"""按市场情报MVP需求重填功能点工作量评估表。"""
from collections import OrderedDict

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side

SRC = r"e:\药明生物MVP需求功能点工作量评估20260625-v0.3(2).xlsx"
# 原文件若被占用则另存此路径
OUT = r"e:\药明生物MVP需求功能点工作量评估20260625-v0.4-市场情报.xlsx"

# (序号, 模块, 功能点, 功能说明, 后端人天, 前端人天)
FEATURES = [
    (
        1,
        "市场管线情报",
        "外部数据库对接与管线列表展示",
        "对接外部数据库，提取并展示公司名称、管线、类型（Modality）、阶段（Stage）、已知CDMO、MVP匹配评分（Fit）、触发信号（Trigger）等关键字段",
        3,
        2,
    ),
    (
        2,
        "市场管线情报",
        "多维筛选与排序",
        "支持按平台（Platform）、技术类型（Modality）、阶段（Stage）、区域（Region）、触发事件（Trigger）、匹配评分（MVP Fit Score）进行筛选与排序",
        1,
        2,
    ),
    (
        3,
        "市场管线情报",
        "（选）AI联网市场信号雷达",
        "可选：使用AI联网查询市面其他CDMO及pipeline对应甲方公司新闻/信号，覆盖工厂关闭、合作终止、融资完成、临床里程碑、资产交易、裁员重组等，并按优先级展示于信号雷达区",
        5,
        2,
    ),
    (
        4,
        "公司画像",
        "PPT上传与基础字段归档",
        "用户上传PPT至系统/数据库，上传时填写公司名称、区域、类型等基础字段并保存；填写信息用于后续预览展示与筛选检索",
        2,
        2,
    ),
    (
        5,
        "公司画像",
        "PPT邮件发送至公司邮箱",
        "将已制作完成的PPT（甲方提供）发送至对应公司邮箱，支持选择目标公司并触发邮件投递",
        2,
        1,
    ),
    (
        6,
        "公司画像",
        "PPT首页内容渲染",
        "解析并渲染所提供PPT的首页内容，用于公司画像页概览展示（封面/首页关键信息可视化）",
        3,
        2,
    ),
    (
        7,
        "公司画像",
        "PPT预览与PC端下载",
        "提供PPT在线预览；支持本地下载，但仅限PC端启用下载能力，移动端不支持下载",
        1,
        2,
    ),
    (
        8,
        "公司画像",
        "公司清单搜索与筛选",
        "基于已上传的公司清单，提供搜索与多条件筛选能力，快速定位目标公司画像",
        1,
        1,
    ),
    (
        9,
        "机会推进管理",
        "Excel机会信息可视化（独立页）",
        "独立页面可视化展示Excel中的机会信息：公司平台、类型、项目类型、预估价值、BD Owner、Technical Owner等",
        2,
        2,
    ),
    (
        10,
        "机会推进管理",
        "机会列表与商业推进阶段关键字提取（独立页）",
        "独立页面将机会信息列表与商业推进阶段（Identified→Signed等）作为关键字提取并结构化展示，便于快速阅读当前阶段",
        1,
        2,
    ),
    (
        11,
        "机会推进管理",
        "跟进记录与行动项追踪可视化（独立页）",
        "独立页面可视化展示跟进记录时间线与行动项追踪表（行动、负责人、截止日期、状态、是否升级等）",
        2,
        2,
    ),
    (
        12,
        "机会推进管理",
        "三页面导航与结构拆分",
        "将上述三点能力拆分为三个独立页面分别展示，并提供模块内导航跳转",
        0,
        1,
    ),
    (
        13,
        "机会推进管理",
        "各页面自定义留言板",
        "在机会信息页、推进阶段页、跟进/行动项页每个页面底部增加自定义留言板，支持新增/查看留言",
        2,
        2,
    ),
    (
        14,
        "机会推进管理",
        "（选）留言写回Excel",
        "可选：将新增留言同步写回对应Excel台账，保证页面留言与线下台账一致",
        3,
        1,
    ),
]

MODULE_TEST = {
    "市场管线情报": 2,
    "公司画像": 2,
    "机会推进管理": 2,
}
PM_DAYS = 8
BA_DAYS = 6


def main() -> None:
    wb = openpyxl.load_workbook(SRC)
    ws = wb.active

    for merged in list(ws.merged_cells.ranges):
        ws.unmerge_cells(str(merged))

    for r in range(1, 40):
        for c in range(1, 10):
            ws.cell(r, c).value = None

    font_title = Font(name="微软雅黑", size=14, bold=True)
    font_header = Font(name="微软雅黑", size=11, bold=True, color="FFFFFF")
    font_cell = Font(name="微软雅黑", size=10)
    font_sum = Font(name="微软雅黑", size=10, bold=True)
    font_sum_num = Font(name="微软雅黑", size=11, bold=True)

    fill_header = PatternFill("solid", fgColor="C00000")
    fill_yellow = PatternFill("solid", fgColor="FFFF00")
    fill_opt = PatternFill("solid", fgColor="FFF2CC")
    fill_sum = PatternFill("solid", fgColor="DDEBF7")
    fill_total = PatternFill("solid", fgColor="FCE4D6")

    align_c = Alignment(horizontal="center", vertical="center", wrap_text=True)
    align_l = Alignment(horizontal="left", vertical="center", wrap_text=True)
    align_r = Alignment(horizontal="right", vertical="center")

    thin = Side(style="thin", color="000000")
    border = Border(left=thin, right=thin, top=thin, bottom=thin)

    n = len(FEATURES)
    first_data = 3
    last_data = first_data + n - 1

    ws.merge_cells("A1:I1")
    ws["A1"] = "药明生物市场情报MVP需求功能点工作量评估"
    ws["A1"].font = font_title
    ws["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws.row_dimensions[1].height = 28

    headers = [
        "序号",
        "模块",
        "功能点",
        "功能说明",
        "PM",
        "BA",
        "后端工程师",
        "前端工程师",
        "测试工程师",
    ]
    for c, h in enumerate(headers, 1):
        cell = ws.cell(2, c, h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = align_c
        cell.border = border
    ws.row_dimensions[2].height = 32

    for i, (seq, mod, name, desc, be, fe) in enumerate(FEATURES):
        r = first_data + i
        vals = [seq, mod, name, desc, None, None, be, fe, None]
        for c, v in enumerate(vals, 1):
            cell = ws.cell(r, c, v)
            cell.font = font_cell
            cell.border = border
            cell.alignment = align_c if c in (1, 2, 5, 6, 7, 8, 9) else align_l
            if c in (2, 3, 4):
                cell.fill = fill_opt if "（选）" in name else fill_yellow
        ws.row_dimensions[r].height = 48 if len(desc) > 60 else 36

    ws.merge_cells(
        start_row=first_data, start_column=5, end_row=last_data, end_column=5
    )
    ws.merge_cells(
        start_row=first_data, start_column=6, end_row=last_data, end_column=6
    )
    for col, days in ((5, PM_DAYS), (6, BA_DAYS)):
        cell = ws.cell(first_data, col, days)
        cell.font = font_cell
        cell.alignment = align_c
        cell.border = border
        for rr in range(first_data, last_data + 1):
            ws.cell(rr, col).border = border

    ranges = OrderedDict()
    for i, (_, mod, *_rest) in enumerate(FEATURES):
        r = first_data + i
        if mod not in ranges:
            ranges[mod] = [r, r]
        else:
            ranges[mod][1] = r

    for mod, (rs, re) in ranges.items():
        if rs != re:
            ws.merge_cells(start_row=rs, start_column=9, end_row=re, end_column=9)
        cell = ws.cell(rs, 9, MODULE_TEST[mod])
        cell.font = font_cell
        cell.alignment = align_c
        cell.border = border
        for rr in range(rs, re + 1):
            ws.cell(rr, 9).border = border

    r_sum = last_data + 1
    r_price = last_data + 2
    r_fee = last_data + 3
    r_total = last_data + 4

    ws.merge_cells(start_row=r_sum, start_column=1, end_row=r_sum, end_column=3)
    ws.cell(r_sum, 1, "客户报价应以中的组合方案为准（（选）为可选功能，报价可剔除）")
    ws.cell(r_sum, 1).font = font_sum
    ws.cell(r_sum, 1).alignment = align_c
    for c in range(1, 4):
        ws.cell(r_sum, c).border = border

    ws.cell(r_sum, 4, "人天小计：").font = Font(name="宋体", size=11)
    ws.cell(r_sum, 4).alignment = align_r
    ws.cell(r_sum, 4).border = border

    for c, col in enumerate(["E", "F", "G", "H", "I"], 5):
        cell = ws.cell(r_sum, c, f"=SUM({col}{first_data}:{col}{last_data})")
        cell.font = font_sum_num
        cell.alignment = align_c
        cell.border = border
        cell.fill = fill_sum

    ws.merge_cells(start_row=r_price, start_column=1, end_row=r_price, end_column=4)
    ws.cell(r_price, 1, "人天单价：")
    ws.cell(r_price, 1).font = font_sum
    ws.cell(r_price, 1).alignment = align_c
    for c in range(1, 5):
        ws.cell(r_price, c).border = border
    for c, p in ((5, 2000), (6, 1700), (7, 1500), (8, 1500), (9, 1000)):
        cell = ws.cell(r_price, c, p)
        cell.font = font_sum
        cell.alignment = align_c
        cell.border = border

    ws.merge_cells(start_row=r_fee, start_column=1, end_row=r_fee, end_column=4)
    ws.cell(r_fee, 1, "费用小计：")
    ws.cell(r_fee, 1).font = font_sum
    ws.cell(r_fee, 1).alignment = align_c
    for c in range(1, 5):
        ws.cell(r_fee, c).border = border
    for c, col in ((5, "E"), (6, "F"), (7, "G"), (8, "H"), (9, "I")):
        cell = ws.cell(r_fee, c, f"={col}{r_sum}*{col}{r_price}")
        cell.font = font_sum_num
        cell.alignment = align_c
        cell.border = border
        cell.fill = fill_sum

    ws.merge_cells(start_row=r_total, start_column=1, end_row=r_total, end_column=4)
    ws.cell(r_total, 1, "合计：")
    ws.cell(r_total, 1).font = font_sum
    ws.cell(r_total, 1).alignment = align_c
    for c in range(1, 7):
        ws.cell(r_total, c).border = border
    ws.merge_cells(start_row=r_total, start_column=7, end_row=r_total, end_column=9)
    cell = ws.cell(
        r_total, 7, f"=E{r_fee}+F{r_fee}+G{r_fee}+H{r_fee}+I{r_fee}"
    )
    cell.font = Font(name="微软雅黑", size=12, bold=True, color="C00000")
    cell.alignment = align_c
    cell.border = border
    cell.fill = fill_total
    for c in range(7, 10):
        ws.cell(r_total, c).border = border

    ws.column_dimensions["A"].width = 6
    ws.column_dimensions["B"].width = 16
    ws.column_dimensions["C"].width = 36
    ws.column_dimensions["D"].width = 62
    ws.column_dimensions["E"].width = 12
    ws.column_dimensions["F"].width = 13
    ws.column_dimensions["G"].width = 13
    ws.column_dimensions["H"].width = 13
    ws.column_dimensions["I"].width = 13
    ws.freeze_panes = "A3"

    for r in range(r_total + 1, 35):
        for c in range(1, 10):
            cell = ws.cell(r, c)
            cell.value = None
            cell.border = Border()
            cell.fill = PatternFill()

    saved = SRC
    try:
        wb.save(SRC)
    except PermissionError:
        wb.save(OUT)
        saved = OUT
        print(f"WARNING: {SRC} is locked, saved to {OUT}")

    be = sum(x[4] for x in FEATURES)
    fe = sum(x[5] for x in FEATURES)
    qa = sum(MODULE_TEST.values())
    print(f"saved: {saved}")
    print(f"rows: {first_data}-{last_data}, summary: {r_sum}-{r_total}")
    print(f"PM={PM_DAYS} BA={BA_DAYS} BE={be} FE={fe} QA={qa}")
    print(f"days={PM_DAYS + BA_DAYS + be + fe + qa}")
    print(
        "cost=",
        PM_DAYS * 2000 + BA_DAYS * 1700 + be * 1500 + fe * 1500 + qa * 1000,
    )


if __name__ == "__main__":
    main()
