"""将业务 JSON 渲染为 PDF（Demo）。"""
import base64
import io
import json
import os
from datetime import datetime
from typing import Any, Dict, List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

_FONT_NAME = "ZhFont"
_FONT_REGISTERED = False


def _register_chinese_font() -> str:
    global _FONT_REGISTERED
    if _FONT_REGISTERED:
        return _FONT_NAME

    candidates = [
        os.getenv("PDF_FONT_PATH", ""),
        "C:/Windows/Fonts/simhei.ttf",
        "C:/Windows/Fonts/msyh.ttc",
        "/usr/share/fonts/truetype/wqy/wqy-microhei.ttc",
        "/System/Library/Fonts/PingFang.ttc",
    ]
    for path in candidates:
        if path and os.path.isfile(path):
            try:
                pdfmetrics.registerFont(TTFont(_FONT_NAME, path))
                _FONT_REGISTERED = True
                return _FONT_NAME
            except Exception:
                continue

    _FONT_REGISTERED = True
    return "Helvetica"


def _styles(font: str):
    base = getSampleStyleSheet()
    return {
        "title": ParagraphStyle(
            "title",
            parent=base["Heading1"],
            fontName=font,
            fontSize=18,
            leading=24,
            spaceAfter=8,
            alignment=1,
        ),
        "meta": ParagraphStyle(
            "meta",
            parent=base["Normal"],
            fontName=font,
            fontSize=9,
            textColor=colors.grey,
            alignment=1,
            spaceAfter=12,
        ),
        "h2": ParagraphStyle(
            "h2",
            parent=base["Heading2"],
            fontName=font,
            fontSize=12,
            leading=16,
            spaceBefore=10,
            spaceAfter=6,
        ),
        "body": ParagraphStyle(
            "body",
            parent=base["Normal"],
            fontName=font,
            fontSize=10,
            leading=14,
        ),
    }


def _escape(text: Any) -> str:
    s = "" if text is None else str(text)
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _kv_table(rows: List[List[str]], font: str) -> Table:
    data = [[_escape(c) for c in row] for row in rows]
    table = Table(data, colWidths=[45 * mm, 120 * mm])
    table.setStyle(
        TableStyle(
            [
                ("FONTNAME", (0, 0), (-1, -1), font),
                ("FONTSIZE", (0, 0), (-1, -1), 9),
                ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f5f5f5")),
                ("TEXTCOLOR", (0, 0), (0, -1), colors.HexColor("#666666")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e8e8e8")),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return table


def _flatten_section(data: Dict[str, Any], labels: Dict[str, str]) -> List[List[str]]:
    rows = []
    for key, label in labels.items():
        if key in data and data[key] not in (None, ""):
            rows.append([label, str(data[key])])
    return rows


def _build_story(data: Dict[str, Any], font: str) -> list:
    styles = _styles(font)
    story = []

    title = data.get("title") or "业务报告"
    generated = data.get("generated_at") or datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    story.append(Paragraph(_escape(title), styles["title"]))
    story.append(Paragraph(f"生成时间：{_escape(generated)}", styles["meta"]))

    report_type = data.get("report_type", "")

    if report_type == "sample_transfer" and data.get("order"):
        order = data["order"]
        story.append(Paragraph("基本信息", styles["h2"]))
        story.append(
            _kv_table(
                _flatten_section(
                    order,
                    {
                        "order_no": "交接单号",
                        "status": "状态",
                        "supplier": "送样方",
                        "transport_date": "送样日期",
                        "contact_name": "送样人",
                        "contact_dept": "送样部门",
                        "receive_dept_name": "接收部门",
                        "project_no": "项目号",
                        "sample_name": "样品名称",
                        "batch_no": "批号",
                        "quantity": "数量",
                        "sample_unit": "单位",
                        "sample_status": "样品状态",
                        "packaging": "包装方式",
                        "storage_condition": "存储条件",
                        "remark": "备注",
                    },
                ),
                font,
            )
        )

    elif report_type == "gemba_session":
        session = data.get("session") or {}
        stats = data.get("statistics") or {}
        story.append(Paragraph("活动信息", styles["h2"]))
        story.append(
            _kv_table(
                _flatten_section(
                    session,
                    {
                        "session_no": "活动编号",
                        "area": "区域",
                        "initiator_name": "发起人",
                        "department_name": "部门",
                        "initiate_date": "日期",
                        "status": "状态",
                    },
                ),
                font,
            )
        )
        story.append(Spacer(1, 6))
        story.append(Paragraph("统计数据", styles["h2"]))
        story.append(
            _kv_table(
                _flatten_section(
                    stats,
                    {
                        "issue_total": "问题总数",
                        "resolved": "已整改",
                        "resolve_rate": "解决率",
                        "avg_resolve_hours": "平均解决时长(h)",
                    },
                ),
                font,
            )
        )
        issues = data.get("issues") or []
        if issues:
            story.append(Spacer(1, 6))
            story.append(Paragraph("问题清单", styles["h2"]))
            issue_rows = [["问题", "Owner", "状态", "截止日期"]]
            for item in issues:
                issue_rows.append(
                    [
                        str(item.get("title", "")),
                        str(item.get("owner_name", "")),
                        str(item.get("status", "")),
                        str(item.get("deadline", "")),
                    ]
                )
            table = Table(issue_rows, colWidths=[55 * mm, 30 * mm, 25 * mm, 35 * mm])
            table.setStyle(
                TableStyle(
                    [
                        ("FONTNAME", (0, 0), (-1, -1), font),
                        ("FONTSIZE", (0, 0), (-1, -1), 8),
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#108ee9")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e8e8e8")),
                        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                        ("LEFTPADDING", (0, 0), (-1, -1), 4),
                        ("TOPPADDING", (0, 0), (-1, -1), 3),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
                    ]
                )
            )
            story.append(table)
    else:
        story.append(Paragraph("原始数据", styles["h2"]))
        story.append(Paragraph(f"<pre>{_escape(json.dumps(data, ensure_ascii=False, indent=2))}</pre>", styles["body"]))

    timeline = data.get("timeline") or []
    if timeline:
        story.append(Spacer(1, 6))
        story.append(Paragraph("流程节点", styles["h2"]))
        tl_rows = [["步骤", "操作人", "时间"]]
        for item in timeline:
            tl_rows.append(
                [
                    str(item.get("step", "")),
                    str(item.get("operator", "")),
                    str(item.get("time", "")),
                ]
            )
        table = Table(tl_rows, colWidths=[50 * mm, 40 * mm, 75 * mm])
        table.setStyle(
            TableStyle(
                [
                    ("FONTNAME", (0, 0), (-1, -1), font),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#13c2c2")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#e8e8e8")),
                ]
            )
        )
        story.append(table)

    revisions = data.get("revisions") or []
    if revisions:
        story.append(Spacer(1, 6))
        story.append(Paragraph("修订历史", styles["h2"]))
        for i, rev in enumerate(revisions, 1):
            story.append(
                Paragraph(
                    f"{i}. {_escape(rev.get('content', ''))} "
                    f"（确认人：{_escape(rev.get('reviewer_name', '-'))} "
                    f"{_escape(rev.get('reviewed_at', ''))}）",
                    styles["body"],
                )
            )

    story.append(Spacer(1, 12))
    story.append(Paragraph("— iOffice Demo 自动生成 —", styles["meta"]))
    return story


def json_to_pdf_bytes(data: Dict[str, Any]) -> bytes:
    font = _register_chinese_font()
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=data.get("title") or "report",
    )
    doc.build(_build_story(data, font))
    return buffer.getvalue()


def json_to_pdf_base64(data: Dict[str, Any]) -> str:
    return base64.b64encode(json_to_pdf_bytes(data)).decode("ascii")


def suggest_filename(data: Dict[str, Any]) -> str:
    report_type = data.get("report_type", "report")
    order_no = (data.get("order") or {}).get("order_no")
    session_no = (data.get("session") or {}).get("session_no")
    code = order_no or session_no or datetime.now().strftime("%Y%m%d%H%M%S")
    return f"{report_type}_{code}.pdf"
