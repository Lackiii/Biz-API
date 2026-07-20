from datetime import datetime
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


class SessionStatus(str, Enum):
    INITIATED = "INITIATED"
    ONSITE = "ONSITE"
    TRACKING = "TRACKING"
    CLOSED = "CLOSED"


class IssueStatus(str, Enum):
    TODO = "TODO"
    IN_PROGRESS = "IN_PROGRESS"
    DONE = "DONE"
    ESCALATED = "ESCALATED"


class Participant(BaseModel):
    user_id: str
    name: str


class GembaSessionCreate(BaseModel):
    initiator_id: str
    initiator_name: str
    department_id: str
    department_name: str
    initiate_date: str
    themes: List[str] = Field(default_factory=list)
    participants: List[Participant] = Field(default_factory=list)
    area: str


class GembaSessionOut(GembaSessionCreate):
    id: int
    status: SessionStatus
    created_at: datetime


class GembaIssueCreate(BaseModel):
    description: str
    issue_type: str = "其他"
    evidence_urls: List[str] = Field(default_factory=list)
    owner_id: str
    owner_name: str
    deadline: str


class GembaIssueOut(GembaIssueCreate):
    id: int
    session_id: int
    status: IssueStatus
    is_escalated: bool = False
    created_at: datetime


class GembaTrackingCreate(BaseModel):
    title: str
    rectification_evidence_urls: List[str] = Field(default_factory=list)
    escalation_note: str = ""
    escalated_to: str = ""
    follow_up_note: str = ""


class GembaTrackingOut(GembaTrackingCreate):
    id: int
    issue_id: int
    created_at: datetime


class TaskTransferRequest(BaseModel):
    task_id: int
    new_owner_id: str
    new_owner_name: Optional[str] = None
    reason: str


class LoginRequest(BaseModel):
    code: str
    corp_id: Optional[str] = Field(None, description="企业 corpId，小程序端 dd.corpId")


class LoginResponse(BaseModel):
    token: str
    user_info: dict
