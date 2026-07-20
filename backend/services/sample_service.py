from datetime import datetime
from typing import Dict, List, Optional

from schemas.sample import (
    SampleOrderCreate,
    SampleOrderOut,
    SampleReceiveRequest,
    SampleRevisionCreate,
    SampleSendRequest,
)


class SampleStore:
    def __init__(self):
        self.orders: Dict[int, dict] = {}
        self.revisions: Dict[int, dict] = {}
        self._next_id = 1
        self._order_seq = 1000

    def _id(self) -> int:
        val = self._next_id
        self._next_id += 1
        return val

    def _order_no(self) -> str:
        self._order_seq += 1
        date = datetime.utcnow()
        ymd = date.strftime("%Y%m%d")
        return f"SY{ymd}{str(self._order_seq)[-4:]}"

    def create(self, payload: SampleOrderCreate, sender: dict) -> SampleOrderOut:
        oid = self._id()
        order_no = self._order_no()
        record = {
            **payload.model_dump(),
            "id": oid,
            "order_no": order_no,
            "sender_id": sender["user_id"],
            "sender_name": sender["name"],
            "send_dept_id": "dept_prod",
            "send_dept_name": "生产部",
            "qr_code_token": f"QR_{order_no}_{int(datetime.utcnow().timestamp())}",
            "status": 0,
            "created_at": datetime.utcnow(),
        }
        self.orders[oid] = record
        return SampleOrderOut(**record)

    def list_orders(self, view: str = "dept", user: Optional[dict] = None) -> List[SampleOrderOut]:
        items = list(self.orders.values())
        if user and view == "mine":
            items = [
                o
                for o in items
                if o["sender_id"] == user["user_id"] or o.get("receiver_id") == user["user_id"]
            ]
        elif user and view == "dept":
            items = [
                o
                for o in items
                if o["send_dept_id"] == user["dept_id"] or o["receive_dept_id"] == user["dept_id"]
            ]
        return [SampleOrderOut(**o) for o in sorted(items, key=lambda x: x["id"], reverse=True)]

    def get(self, order_id: int) -> Optional[dict]:
        order = self.orders.get(order_id)
        if not order:
            return None
        revisions = [r for r in self.revisions.values() if r["order_id"] == order_id]
        return {**order, "revisions": revisions}

    def get_by_token(self, token: str) -> Optional[dict]:
        for o in self.orders.values():
            if o["qr_code_token"] == token or o["order_no"] == token:
                return self.get(o["id"])
        return None

    def confirm_send(self, order_id: int, payload: SampleSendRequest) -> SampleOrderOut:
        order = self.orders.get(order_id)
        if not order:
            raise KeyError("Order not found")
        order["send_time"] = payload.send_time
        order["send_confirmed_at"] = datetime.utcnow().isoformat()
        order["sample_match"] = payload.sample_match
        order["sender_signature"] = payload.sender_signature
        order["sender_sign_date"] = payload.sender_sign_date or payload.send_time.split(" ")[0]
        order["sender_sign_time"] = payload.sender_sign_time or payload.send_time
        order["status"] = 1
        return SampleOrderOut(**order)

    def receive(self, payload: SampleReceiveRequest, user: dict) -> SampleOrderOut:
        order_data = self.get_by_token(payload.qr_token)
        if not order_data:
            raise KeyError("Order not found")
        order = self.orders[order_data["id"]]
        if order["status"] != 1:
            raise ValueError("Invalid status")
        if order["receive_dept_id"] != user["dept_id"]:
            raise PermissionError("Dept mismatch")
        order["receiver_id"] = user["user_id"]
        order["receiver_name"] = payload.receiver_name or user["name"]
        order["receiver_date"] = payload.receiver_date or datetime.utcnow().strftime("%Y-%m-%d")
        order["receive_comment"] = payload.receive_comment
        order["received_at"] = datetime.utcnow().isoformat()
        order["status"] = 2
        return SampleOrderOut(**order)

    def add_revision(self, order_id: int, payload: SampleRevisionCreate) -> dict:
        if order_id not in self.orders:
            raise KeyError("Order not found")
        rid = self._id()
        record = {
            **payload.model_dump(),
            "id": rid,
            "order_id": order_id,
            "reviewed_at": datetime.utcnow().isoformat(),
            "created_at": datetime.utcnow().isoformat(),
        }
        self.revisions[rid] = record
        return record

    def archive(self, order_id: int) -> SampleOrderOut:
        order = self.orders.get(order_id)
        if not order:
            raise KeyError("Order not found")
        order["status"] = 3
        return SampleOrderOut(**order)


store = SampleStore()
DEMO_USER = {"user_id": "user_demo", "name": "张三", "dept_id": "dept_qc", "dept_name": "QC 检测中心"}
