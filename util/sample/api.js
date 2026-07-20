/**
 * 送样 REST 客户端
 * MVP 文档已公开：扫码签收 POST /sample/receive
 * 其余单据接口若后端未部署，页面仍可走 mock
 */
import { request, buildQuery } from '/util/request';

export function receiveOrder(payload) {
  return request({
    url: '/sample/receive',
    method: 'POST',
    data: {
      qr_token: payload.qr_token || payload.qr_code_token || payload.token,
    },
  });
}

// ---- 以下为扩展接口（文档未列时可能 404，调用方自行兜底） ----

export function createOrder(payload) {
  return request({ url: '/sample/orders', method: 'POST', data: payload });
}

export function listOrders(params = {}) {
  return request({ url: `/sample/orders${buildQuery(params)}` });
}

export function getOrder(id) {
  return request({ url: `/sample/orders/${id}` });
}

export function confirmSend(orderId, payload) {
  return request({ url: `/sample/orders/${orderId}/send`, method: 'POST', data: payload });
}

export function addRevision(orderId, payload) {
  return request({ url: `/sample/orders/${orderId}/revisions`, method: 'POST', data: payload });
}

export function archiveOrder(orderId) {
  return request({ url: `/sample/orders/${orderId}/archive`, method: 'POST' });
}
