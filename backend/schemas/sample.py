from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SampleOrderCreate(BaseModel):
    supplier: str
    transport_date: str
    contact_name: str = ""
    contact_dept: str = ""
    contact_email: str = ""
    transport_conditions: List[str] = Field(default_factory=list)
    transport_condition_other: str = ""
    batch_no: str
    sample_name: str
    concentration: str = ""
    specification: str = ""
    storage_condition: str = ""
    quantity: str = ""
    remark: str = ""
    receive_dept_id: str
    receive_dept_name: str
    sample_photos: List[str] = Field(default_factory=list)


class SampleOrderOut(BaseModel):
    id: int
    order_no: str
    supplier: str
    transport_date: str
    contact_name: str
    contact_dept: str
    contact_email: str
    transport_conditions: List[str]
    transport_condition_other: str = ""
    batch_no: str
    sample_name: str
    concentration: str = ""
    specification: str = ""
    storage_condition: str = ""
    quantity: str = ""
    remark: str = ""
    sender_id: str
    sender_name: str
    send_dept_id: str
    send_dept_name: str
    receive_dept_id: str
    receive_dept_name: str
    receiver_id: Optional[str] = None
    receiver_name: Optional[str] = None
    receiver_date: Optional[str] = None
    qr_code_token: str
    sender_signature: Optional[str] = None
    sender_sign_date: Optional[str] = None
    sender_sign_time: Optional[str] = None
    send_time: Optional[str] = None
    receive_comment: Optional[str] = None
    status: int
    created_at: datetime


class SampleSendRequest(BaseModel):
    send_time: str
    sender_signature: str
    sender_sign_date: str = ""
    sender_sign_time: str = ""
    sample_match: bool = True
    sample_photos: List[str] = Field(default_factory=list)


class SampleReceiveRequest(BaseModel):
    qr_token: str
    receiver_name: str = ""
    receiver_date: str = ""
    receive_comment: str = ""
    receive_photos: List[str] = Field(default_factory=list)


class SampleRevisionCreate(BaseModel):
    content: str
    attachment_urls: List[str] = Field(default_factory=list)
    reviewer_id: str
    reviewer_name: str
