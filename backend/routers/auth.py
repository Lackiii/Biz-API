"""钉钉小程序免登：authCode → access_token → getuserinfo → JWT。"""
import os
from typing import Optional

from fastapi import APIRouter, HTTPException, Query

from schemas.gemba import LoginRequest, LoginResponse
from services.dingtalk_service import DingTalkAuthError, dingtalk_service

router = APIRouter(prefix="/api/v1", tags=["auth"])


def _demo_user(code: str) -> dict:
    return {
        "user_id": os.getenv("DEMO_USER_ID", "user_demo"),
        "name": os.getenv("DEMO_USER_NAME", "张三"),
        "dept_id": os.getenv("DEMO_DEPT_ID", "dept_qc"),
        "dept_name": os.getenv("DEMO_DEPT_NAME", "QC 检测中心"),
        "email": os.getenv("DEMO_USER_EMAIL", "zhangsan@example.com"),
        "union_id": None,
        "mock": True,
        "auth_code_hint": code[:8] + "..." if code else "",
    }


def _issue_token(user_id: str) -> str:
    import secrets

    return f"jwt_{user_id}_{secrets.token_hex(8)}"


@router.post("/auth/login", response_model=LoginResponse)
def login(payload: LoginRequest):
    """
    小程序免登标准流程（服务端）：
    1. 前端 dd.getAuthCode 得到 code
    2. 本接口用 Client ID/Secret 换 access_token
    3. 调用 topapi/v2/user/getuserinfo 换取 userid / unionId / name
  """
    if not payload.code:
        raise HTTPException(status_code=400, detail="缺少免登授权码 code")

    if dingtalk_service.has_credentials:
        try:
            user_info = dingtalk_service.get_user_by_auth_code(
                payload.code, corp_id=payload.corp_id
            )
            user_info["mock"] = False
            return LoginResponse(
                token=_issue_token(user_info["user_id"]),
                user_info=user_info,
            )
        except DingTalkAuthError as e:
            raise HTTPException(
                status_code=502,
                detail=f"钉钉免登失败: {e}",
            ) from e
        except Exception as e:
            raise HTTPException(
                status_code=502,
                detail=f"钉钉接口调用异常: {e}",
            ) from e

    # 未配置 Client ID/Secret 时降级（本地开发）
    return LoginResponse(
        token=_issue_token("user_demo"),
        user_info=_demo_user(payload.code),
    )


@router.get("/auth/me")
def me():
    return {
        "message": "请携带 Authorization: Bearer <token>",
        "dingtalk_configured": dingtalk_service.has_credentials,
    }


@router.get("/org/users/{userid}/departments")
def get_user_departments(
    userid: str,
    corp_id: Optional[str] = Query(None),
):
    """查询指定人员所属部门，供发起 Gemba 时代他人发起时选择发起部门。"""
    if not userid:
        raise HTTPException(status_code=400, detail="缺少 userid")

    if dingtalk_service.has_credentials:
        try:
            return dingtalk_service.get_user_departments(userid, corp_id=corp_id)
        except DingTalkAuthError as e:
            raise HTTPException(
                status_code=502,
                detail=f"查询用户部门失败: {e}",
            ) from e
        except Exception as e:
            raise HTTPException(
                status_code=502,
                detail=f"钉钉接口调用异常: {e}",
            ) from e

    # 本地未配置钉钉凭证时的演示数据
    return [
        {
            "dept_id": os.getenv("DEMO_DEPT_ID", "dept_qc"),
            "dept_name": os.getenv("DEMO_DEPT_NAME", "QC 检测中心"),
        },
        {"dept_id": "dept_prod", "dept_name": "生产部"},
    ]
