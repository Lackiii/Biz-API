/**
 * 统一 HTTP 请求，自动携带 JWT，解包 { code, message, data }
 */
import { API_BASE_URL } from '/util/config';
import { getToken, logout, login } from '/util/auth';

export function buildQuery(params = {}) {
  const query = Object.keys(params)
    .filter((k) => params[k] != null && params[k] !== '')
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join('&');
  return query ? `?${query}` : '';
}

export function getErrorMessage(err, fallback = '请求失败') {
  if (!err) return fallback;
  if (typeof err === 'string') return err;
  if (err.message) return err.message;
  if (err.errorMessage) return err.errorMessage;
  const body = err.data != null
    ? (typeof err.data === 'string' ? safeParse(err.data) : err.data)
    : null;
  if (body) {
    if (body.message) return body.message;
    if (body.detail) {
      return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    }
  }
  if (err.status) return `HTTP ${err.status}`;
  return fallback;
}

function safeParse(str) {
  try {
    return JSON.parse(str);
  } catch (e) {
    return null;
  }
}

/**
 * @returns {Promise<*>} 成功时返回 data（已解包）；raw=true 时返回完整 body
 */
export function request({ url, method = 'GET', data, header = {}, raw = false }) {
  return new Promise((resolve, reject) => {
    dd.httpRequest({
      url: url.startsWith('http') ? url : `${API_BASE_URL}${url}`,
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: getToken() ? `Bearer ${getToken()}` : '',
        ...header,
      },
      data: data ? JSON.stringify(data) : undefined,
      dataType: 'json',
      success: (res) => {
        if (res.status === 401) {
          logout();
          login({ silent: true })
            .then(() => reject({ status: 401, message: '登录已过期，请重试' }))
            .catch(reject);
          return;
        }

        const body = typeof res.data === 'string' ? safeParse(res.data) : res.data;

        if (res.status >= 200 && res.status < 300) {
          // 统一信封：{ code, message, data }
          if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'code')) {
            if (body.code === 0 || body.code === '0') {
              resolve(raw ? body : body.data);
              return;
            }
            reject({
              status: res.status,
              code: body.code,
              message: body.message || '业务错误',
              data: body,
            });
            return;
          }
          resolve(body);
          return;
        }

        reject({
          status: res.status,
          message: getErrorMessage({ data: body, status: res.status }),
          data: body,
        });
      },
      fail: reject,
    });
  });
}
