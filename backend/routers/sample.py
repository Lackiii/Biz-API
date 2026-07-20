from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from schemas.sample import (
    SampleOrderCreate,
    SampleOrderOut,
    SampleReceiveRequest,
    SampleRevisionCreate,
    SampleSendRequest,
)
from services.sample_service import DEMO_USER, store

router = APIRouter(prefix="/api/v1/sample", tags=["sample"])


@router.post("/orders", response_model=SampleOrderOut)
def create_order(payload: SampleOrderCreate):
    return store.create(payload, sender={**DEMO_USER, "dept_id": "dept_prod", "dept_name": "生产部"})


@router.get("/orders", response_model=list[SampleOrderOut])
def list_orders(view: str = Query("dept")):
    return store.list_orders(view=view, user=DEMO_USER)


@router.get("/orders/{order_id}")
def get_order(order_id: int):
    data = store.get(order_id)
    if not data:
        raise HTTPException(status_code=404, detail="Order not found")
    return data


@router.post("/orders/{order_id}/send", response_model=SampleOrderOut)
def confirm_send(order_id: int, payload: SampleSendRequest):
    try:
        return store.confirm_send(order_id, payload)
    except KeyError:
        raise HTTPException(status_code=404, detail="Order not found")


@router.post("/receive", response_model=SampleOrderOut)
def receive_order(payload: SampleReceiveRequest):
    try:
        return store.receive(payload, user=DEMO_USER)
    except KeyError:
        raise HTTPException(status_code=404, detail="Order not found")
    except PermissionError:
        raise HTTPException(status_code=403, detail="部门权限校验失败")
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/orders/{order_id}/revisions")
def add_revision(order_id: int, payload: SampleRevisionCreate):
    try:
        return store.add_revision(order_id, payload)
    except KeyError:
        raise HTTPException(status_code=404, detail="Order not found")


@router.post("/orders/{order_id}/archive", response_model=SampleOrderOut)
def archive_order(order_id: int):
    try:
        return store.archive(order_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Order not found")
