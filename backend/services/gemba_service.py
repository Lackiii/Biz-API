"""In-memory store for demo; replace with MySQL in production."""

from datetime import datetime
from typing import Dict, List, Optional

from schemas.gemba import (
    GembaIssueCreate,
    GembaIssueOut,
    GembaSessionCreate,
    GembaSessionOut,
    GembaTrackingCreate,
    GembaTrackingOut,
    IssueStatus,
    SessionStatus,
    TaskTransferRequest,
)


class GembaStore:
    def __init__(self):
        self.sessions: Dict[int, dict] = {}
        self.issues: Dict[int, dict] = {}
        self.tracking: Dict[int, dict] = {}
        self._next_id = 1

    def _id(self) -> int:
        val = self._next_id
        self._next_id += 1
        return val

    def create_session(self, payload: GembaSessionCreate) -> GembaSessionOut:
        sid = self._id()
        record = {
            **payload.model_dump(),
            "id": sid,
            "status": SessionStatus.INITIATED,
            "created_at": datetime.utcnow(),
        }
        self.sessions[sid] = record
        return GembaSessionOut(**record)

    def list_sessions(
        self,
        status: Optional[str] = None,
        department_id: Optional[str] = None,
    ) -> List[GembaSessionOut]:
        items = list(self.sessions.values())
        if status:
            items = [s for s in items if s["status"] == status]
        if department_id:
            items = [s for s in items if s["department_id"] == department_id]
        return [GembaSessionOut(**s) for s in sorted(items, key=lambda x: x["id"], reverse=True)]

    def get_session(self, session_id: int) -> Optional[dict]:
        session = self.sessions.get(session_id)
        if not session:
            return None
        issues = [i for i in self.issues.values() if i["session_id"] == session_id]
        return {**session, "issues": issues}

    def create_issue(self, session_id: int, payload: GembaIssueCreate) -> GembaIssueOut:
        if session_id not in self.sessions:
            raise KeyError("Session not found")
        iid = self._id()
        record = {
            **payload.model_dump(),
            "id": iid,
            "session_id": session_id,
            "status": IssueStatus.TODO,
            "is_escalated": False,
            "created_at": datetime.utcnow(),
        }
        self.issues[iid] = record
        self.sessions[session_id]["status"] = SessionStatus.ONSITE
        return GembaIssueOut(**record)

    def list_my_tasks(self, owner_id: str) -> List[GembaIssueOut]:
        items = [i for i in self.issues.values() if i["owner_id"] == owner_id]
        return [GembaIssueOut(**i) for i in sorted(items, key=lambda x: x["id"], reverse=True)]

    def transfer_task(self, payload: TaskTransferRequest) -> GembaIssueOut:
        issue = self.issues.get(payload.task_id)
        if not issue:
            raise KeyError("Issue not found")
        issue["owner_id"] = payload.new_owner_id
        if payload.new_owner_name:
            issue["owner_name"] = payload.new_owner_name
        issue["change_reason"] = payload.reason
        return GembaIssueOut(**issue)

    def add_tracking(self, issue_id: int, payload: GembaTrackingCreate) -> GembaTrackingOut:
        issue = self.issues.get(issue_id)
        if not issue:
            raise KeyError("Issue not found")
        tid = self._id()
        record = {
            **payload.model_dump(),
            "id": tid,
            "issue_id": issue_id,
            "created_at": datetime.utcnow(),
        }
        self.tracking[tid] = record
        issue["status"] = IssueStatus.ESCALATED if payload.escalation_note else IssueStatus.IN_PROGRESS
        issue["is_escalated"] = bool(payload.escalation_note)
        session = self.sessions.get(issue["session_id"])
        if session:
            session["status"] = SessionStatus.TRACKING
        return GembaTrackingOut(**record)

    def close_session(self, session_id: int) -> GembaSessionOut:
        session = self.sessions.get(session_id)
        if not session:
            raise KeyError("Session not found")
        session["status"] = SessionStatus.CLOSED
        return GembaSessionOut(**session)

    def export_sessions(self) -> List[dict]:
        result = []
        for s in self.list_sessions():
            sid = s.id
            issues = [i for i in self.issues.values() if i["session_id"] == sid]
            tracking = []
            for i in issues:
                tracking.extend([t for t in self.tracking.values() if t["issue_id"] == i["id"]])
            result.append({**s.model_dump(), "issues": issues, "tracking": tracking})
        return result


store = GembaStore()
