"""钉钉开放平台 API 封装（企业内部应用小程序免登）。"""
import os
import time
from typing import Any, Dict, List, Optional, Tuple

import httpx

TOKEN_URL = "https://api.dingtalk.com/v1.0/oauth2/{corp_id}/token"
USER_INFO_URL = "https://oapi.dingtalk.com/topapi/v2/user/getuserinfo"
USER_GET_URL = "https://oapi.dingtalk.com/topapi/v2/user/get"
DEPT_GET_URL = "https://oapi.dingtalk.com/topapi/v2/department/get"


class DingTalkAuthError(Exception):
    def __init__(self, message: str, *, code: Optional[int] = None):
        super().__init__(message)
        self.code = code


class DingTalkService:
    """实现官方免登流程：access_token → getuserinfo(code)。"""

    def __init__(self) -> None:
        self.client_id = (
            os.getenv("DINGTALK_CLIENT_ID")
            or os.getenv("DINGTALK_APP_KEY")
            or ""
        ).strip()
        self.client_secret = (
            os.getenv("DINGTALK_CLIENT_SECRET")
            or os.getenv("DINGTALK_APP_SECRET")
            or ""
        ).strip()
        self.default_corp_id = os.getenv("DINGTALK_CORP_ID", "").strip()
        self._token_cache: Dict[str, Tuple[str, float]] = {}

    @property
    def has_credentials(self) -> bool:
        return bool(self.client_id and self.client_secret)

    @property
    def configured(self) -> bool:
        """兼容旧判断：已配置 Client 凭证且存在默认 corpId。"""
        return self.has_credentials and bool(self.default_corp_id)

    def resolve_corp_id(self, corp_id: Optional[str]) -> str:
        resolved = (corp_id or self.default_corp_id or "").strip()
        if not resolved:
            raise DingTalkAuthError(
                "缺少 corpId：请由小程序传入 dd.corpId，或在服务端配置 DINGTALK_CORP_ID"
            )
        return resolved

    def get_access_token(self, corp_id: str) -> str:
        cached = self._token_cache.get(corp_id)
        if cached and time.time() < cached[1] - 120:
            return cached[0]

        url = TOKEN_URL.format(corp_id=corp_id)
        with httpx.Client(timeout=15) as client:
            resp = client.post(
                url,
                json={
                    "client_id": self.client_id,
                    "client_secret": self.client_secret,
                    "grant_type": "client_credentials",
                },
            )
            resp.raise_for_status()
            data = resp.json()

        token = data.get("access_token")
        if not token:
            raise DingTalkAuthError("获取 access_token 失败：响应无 token")

        expires_at = time.time() + int(data.get("expires_in", 7200))
        self._token_cache[corp_id] = (token, expires_at)
        return token

    def get_user_by_auth_code(self, code: str, corp_id: Optional[str] = None) -> Dict[str, Any]:
        resolved_corp_id = self.resolve_corp_id(corp_id)
        access_token = self.get_access_token(resolved_corp_id)
        with httpx.Client(timeout=15) as client:
            resp = client.post(
                USER_INFO_URL,
                params={"access_token": access_token},
                json={"code": code},
            )
            resp.raise_for_status()
            body = resp.json()

        errcode = body.get("errcode")
        if errcode != 0:
            raise DingTalkAuthError(
                body.get("errmsg") or "getuserinfo 失败",
                code=errcode,
            )

        result = body.get("result") or {}
        userid = result.get("userid")
        if not userid:
            raise DingTalkAuthError("getuserinfo 未返回 userid")

        return {
            "user_id": userid,
            "name": result.get("name") or "",
            "union_id": result.get("unionid"),
            "associated_unionid": result.get("associated_unionid"),
            "device_id": result.get("device_id"),
            "sys_level": result.get("sys_level"),
            "is_admin": bool(result.get("sys")),
            "corp_id": resolved_corp_id,
            "dept_id": "",
            "dept_name": "",
        }

    def _post_oapi(self, url: str, corp_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        access_token = self.get_access_token(corp_id)
        with httpx.Client(timeout=15) as client:
            resp = client.post(url, params={"access_token": access_token}, json=payload)
            resp.raise_for_status()
            body = resp.json()
        errcode = body.get("errcode")
        if errcode != 0:
            raise DingTalkAuthError(body.get("errmsg") or "钉钉接口调用失败", code=errcode)
        return body.get("result") or {}

    def get_user_departments(
        self, userid: str, corp_id: Optional[str] = None
    ) -> List[Dict[str, str]]:
        """查询用户所属部门列表（dept_id + dept_name）。"""
        resolved_corp_id = self.resolve_corp_id(corp_id)
        user = self._post_oapi(USER_GET_URL, resolved_corp_id, {"userid": userid})
        dept_ids = user.get("dept_id_list") or user.get("department") or []
        departments: List[Dict[str, str]] = []
        for dept_id in dept_ids:
            dept = self._post_oapi(
                DEPT_GET_URL, resolved_corp_id, {"dept_id": int(dept_id)}
            )
            departments.append(
                {
                    "dept_id": str(dept_id),
                    "dept_name": dept.get("name") or str(dept_id),
                }
            )
        return departments


dingtalk_service = DingTalkService()
