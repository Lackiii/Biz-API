/**
 * 钉钉免密登录（官方流程）：
 * 1. dd.getAuthCode + dd.corpId
 * 2. POST /auth/login → 后端换 token + getuserinfo
 * 3. dd.setStorageSync 缓存（非 mock 用户）
 *
 * 对齐 MVP：响应为 { code, message, data: { access_token, refresh_token, user_info } }
 */
import {
  API_BASE_URL,
  AUTH_STORAGE_KEY,
  AUTH_MOCK_FALLBACK,
  MOCK_USER,
} from '/util/config';

function readAuth() {
  try {
    const res = dd.getStorageSync({ key: AUTH_STORAGE_KEY });
    if (res.data) {
      return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
    }
  } catch (e) {
    // ignore
  }
  return null;
}

function writeAuth(data) {
  dd.setStorageSync({ key: AUTH_STORAGE_KEY, data: JSON.stringify(data) });
}

function clearAuth() {
  try {
    dd.removeStorageSync({ key: AUTH_STORAGE_KEY });
  } catch (e) {
    // ignore
  }
}

function parseResponseBody(res) {
  if (!res || res.data == null) return null;
  return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
}

function formatHttpError(res) {
  const body = parseResponseBody(res);
  if (body) {
    if (body.message) return body.message;
    if (body.detail) {
      return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    }
  }
  return (res && res.errorMessage) || `HTTP ${(res && res.status) || '错误'}`;
}

/** 归一化用户信息，兼容页面使用的 user_id / dept_name */
export function normalizeUserInfo(raw) {
  if (!raw) return null;
  const dingtalkUserId = raw.dingtalk_userid || raw.user_id || (raw.id != null ? String(raw.id) : '');
  return {
    ...raw,
    user_id: dingtalkUserId,
    dingtalk_userid: dingtalkUserId,
    dept_id: raw.dept_id || (raw.department_ids && raw.department_ids[0]) || '',
    dept_name: raw.dept_name || raw.department_name || '',
  };
}

function unwrapLoginData(body) {
  if (!body) return null;
  // 统一信封
  if (Object.prototype.hasOwnProperty.call(body, 'code')) {
    if (body.code !== 0 && body.code !== '0') {
      throw new Error(body.message || '登录失败');
    }
    return body.data;
  }
  return body;
}

function getAuthCode() {
  return new Promise((resolve, reject) => {
    dd.getAuthCode({
      corpId: "ding354178bcca10f097723e5defd4f475f5",
      success: (res) => {
        const authCode = res.authCode || res.code;
        if (authCode) {
          resolve(authCode);
          console.log('获取到的authCode:', authCode);
        } else {
          reject(new Error('未获取到免登授权码'));
        }
      },
      fail: (err) => reject(err || new Error('getAuthCode 失败')),
      complete: () => {},
    });
  });
}

/** 读取当前企业 corpId（钉钉小程序内置，无需鉴权） */
export function getCorpId() {
  try {
    console.log('获取到的corpId:', dd.corpId);
    return dd.corpId || '';
  } catch (e) {
    console.log('获取corpId失败:', e);
    return '';
  }
}

function loginWithCode(code, corpId) {
  const payload = { code };
  if (corpId) {
    payload.corp_id = corpId;
  }

  return new Promise((resolve, reject) => {
    dd.httpRequest({
      url: `${API_BASE_URL}/auth/login`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify(payload),
      dataType: 'json',
      success: (res) => {
        if (res.status >= 200 && res.status < 300) {
          try {
            const body = unwrapLoginData(parseResponseBody(res));
            const token = body && (body.access_token || body.token);
            const userInfo = body && body.user_info;
            if (!token || !userInfo) {
              reject(new Error('登录响应格式错误'));
              return;
            }
            if (!AUTH_MOCK_FALLBACK && userInfo.mock) {
              reject(new Error('后端返回演示用户，请确认钉钉应用凭证已配置'));
              return;
            }
            resolve({
              token,
              access_token: token,
              refresh_token: body.refresh_token || '',
              user_info: normalizeUserInfo(userInfo),
            });
          } catch (e) {
            reject(e);
          }
          return;
        }
        reject(new Error(formatHttpError(res)));
      },
      fail: (err) => {
        reject(new Error((err && err.errorMessage) || '无法连接后端，请检查 API 地址与可信域名'));
      },
    });
  });
}

function mockLogin(code, corpId, reason) {
  return {
    token: `mock_${code || 'offline'}_${Date.now()}`,
    user_info: normalizeUserInfo({ ...MOCK_USER, corp_id: corpId || '', mock: true }),
    mockReason: reason || '未知',
  };
}

/** 是否已登录（mock 缓存在不降级模式下视为未登录） */
export function isLoggedIn() {
  const auth = readAuth();
  if (!auth || !auth.token) return false;
  if (!AUTH_MOCK_FALLBACK && auth.mock) return false;
  if (auth.expiresAt && Date.now() > auth.expiresAt) return false;
  return true;
}

export function getToken() {
  const auth = readAuth();
  return (auth && auth.token) || '';
}

export function getRefreshToken() {
  const auth = readAuth();
  return (auth && auth.refresh_token) || '';
}

export function getUser() {
  const auth = readAuth();
  if (auth && auth.user_info && !auth.mock) return auth.user_info;
  if (AUTH_MOCK_FALLBACK && auth && auth.user_info) return auth.user_info;
  return null;
}

export function getAuth() {
  return readAuth();
}

export function logout() {
  clearAuth();
  const app = getApp();
  if (app && app.globalData) {
    app.globalData.hasLogin = false;
    app.globalData.userInfo = null;
  }
}

export function login(options = {}) {
  const { silent = false, force = false } = options;

  if (force) {
    logout();
  } else if (isLoggedIn()) {
    const auth = readAuth();
    syncAppGlobal(auth.user_info);
    return Promise.resolve(auth);
  }

  return getAuthCode()
    .then((code) => {
      const corpId = getCorpId();
      if (!corpId && !AUTH_MOCK_FALLBACK) {
        console.warn('[auth] dd.corpId 为空，模拟器请配置企业 corpId');
      }
      return loginWithCode(code, corpId).catch((err) => {
        if (!AUTH_MOCK_FALLBACK) throw err;
        console.warn('[auth] mock 降级:', err.message || err);
        return mockLogin(code, corpId, err.message);
      });
    })
    .then((body) => {
      const corpId = getCorpId();
      const auth = {
        token: body.token || body.access_token,
        refresh_token: body.refresh_token || '',
        user_info: body.user_info,
        corp_id: (body.user_info && body.user_info.corp_id) || corpId || '',
        loginAt: Date.now(),
        expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
        mock: !!(body.user_info && body.user_info.mock),
        mockReason: body.mockReason || '',
      };
      writeAuth(auth);
      syncAppGlobal(auth.user_info);
      return auth;
    })
    .catch((err) => {
      const msg = (err && err.message) || (err && err.errorMessage) || '登录失败';
      if (!silent) {
        dd.showToast({ type: 'fail', content: msg, duration: 4000 });
      }
      throw err;
    });
}

export function ensureAuth(options = {}) {
  return login({ silent: true, ...options });
}

/** 刷新 access_token */
export function refreshAccessToken() {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return Promise.reject(new Error('无 refresh_token'));
  }
  return new Promise((resolve, reject) => {
    dd.httpRequest({
      url: `${API_BASE_URL}/auth/refresh`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      data: JSON.stringify({ refresh_token: refreshToken }),
      dataType: 'json',
      success: (res) => {
        if (res.status >= 200 && res.status < 300) {
          try {
            const body = unwrapLoginData(parseResponseBody(res));
            const token = body && (body.access_token || body.token);
            if (!token) {
              reject(new Error('刷新 token 响应格式错误'));
              return;
            }
            const prev = readAuth() || {};
            const auth = {
              ...prev,
              token,
              refresh_token: body.refresh_token || prev.refresh_token || '',
              user_info: body.user_info ? normalizeUserInfo(body.user_info) : prev.user_info,
              loginAt: Date.now(),
              expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000,
              mock: false,
            };
            writeAuth(auth);
            syncAppGlobal(auth.user_info);
            resolve(auth);
          } catch (e) {
            reject(e);
          }
          return;
        }
        reject(new Error(formatHttpError(res)));
      },
      fail: (err) => reject(new Error((err && err.errorMessage) || '刷新 token 失败')),
    });
  });
}

function syncAppGlobal(userInfo) {
  const app = getApp();
  if (app && app.globalData) {
    app.globalData.hasLogin = !!userInfo;
    app.globalData.userInfo = userInfo;
  }
}
