from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from schemas.gemba import (
    GembaIssueCreate,
    GembaIssueOut,
    GembaSessionCreate,
    GembaSessionOut,
    GembaTrackingCreate,
    GembaTrackingOut,
    TaskTransferRequest,
)
from services.gemba_service import store

router = APIRouter(prefix="/api/v1", tags=["gemba"])


@router.post("/gemba/sessions", response_model=GembaSessionOut)
def create_session(payload: GembaSessionCreate):
    return store.create_session(payload)


@router.get("/gemba/sessions", response_model=list[GembaSessionOut])
def list_sessions(
    status: Optional[str] = Query(None),
    department_id: Optional[str] = Query(None),
):
    return store.list_sessions(status=status, department_id=department_id)


@router.get("/gemba/sessions/{session_id}")
def get_session(session_id: int):
    data = store.get_session(session_id)
    if not data:
        raise HTTPException(status_code=404, detail="Session not found")
    return data


@router.post("/gemba/sessions/{session_id}/issues", response_model=GembaIssueOut)
def create_issue(session_id: int, payload: GembaIssueCreate):
    try:
        return store.create_issue(session_id, payload)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found")


@router.get("/gemba/tasks/mine", response_model=list[GembaIssueOut])
def list_my_tasks(owner_id: str = Query("user_demo")):
    return store.list_my_tasks(owner_id)


@router.put("/gemba/task/transfer", response_model=GembaIssueOut)
def transfer_task(payload: TaskTransferRequest):
    try:
        return store.transfer_task(payload)
    except KeyError:
        raise HTTPException(status_code=404, detail="Issue not found")


@router.post("/gemba/issues/{issue_id}/tracking", response_model=GembaTrackingOut)
def add_tracking(issue_id: int, payload: GembaTrackingCreate):
    try:
        return store.add_tracking(issue_id, payload)
    except KeyError:
        raise HTTPException(status_code=404, detail="Issue not found")


@router.post("/gemba/sessions/{session_id}/close", response_model=GembaSessionOut)
def close_session(session_id: int):
    try:
        return store.close_session(session_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found")


@router.get("/gemba/sessions/export")
def export_sessions():
    return store.export_sessions()
