"""Demo：JSON → PDF 导出。"""
from typing import Any, Dict

from fastapi import APIRouter, Body
from pydantic import BaseModel, Field

from data.demo_mock import MOCK_GEMBA_REPORT, MOCK_SAMPLE_REPORT
from services.pdf_service import json_to_pdf_base64, suggest_filename

router = APIRouter(prefix="/api/v1/demo", tags=["demo"])


class PdfExportResponse(BaseModel):
    success: bool = True
    filename: str
    pdf_base64: str
    source: str = Field(description="mock | request")


@router.get("/report/mock/sample", response_model=Dict[str, Any])
def mock_sample_report():
    return MOCK_SAMPLE_REPORT


@router.get("/report/mock/gemba", response_model=Dict[str, Any])
def mock_gemba_report():
    return MOCK_GEMBA_REPORT


@router.post("/report/pdf", response_model=PdfExportResponse)
def export_report_pdf(payload: Dict[str, Any] = Body(...)):
    """接收业务 JSON，返回 PDF（base64）。"""
    if not payload:
        payload = MOCK_SAMPLE_REPORT
    return PdfExportResponse(
        filename=suggest_filename(payload),
        pdf_base64=json_to_pdf_base64(payload),
        source="request",
    )


@router.get("/report/pdf/sample", response_model=PdfExportResponse)
def export_sample_pdf_demo():
    """快捷 Demo：用内置 mock 送样单生成 PDF。"""
    return PdfExportResponse(
        filename=suggest_filename(MOCK_SAMPLE_REPORT),
        pdf_base64=json_to_pdf_base64(MOCK_SAMPLE_REPORT),
        source="mock",
    )
