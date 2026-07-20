/**
 * 送样检测单本地 Mock
 */
import { getCurrentUser } from '/util/user';

export { getCurrentUser };

function load() {
  try {
    const res = dd.getStorageSync({ key: STORAGE_KEY });
    if (res.data) return JSON.parse(res.data);
  } catch (e) {
    // ignore
  }
  return { orders: [], revisions: [], nextId: 1, orderSeq: 1000 };
}

function save(data) {
  dd.setStorageSync({ key: STORAGE_KEY, data: JSON.stringify(data) });
}

function nextId(store) {
  const id = store.nextId;
  store.nextId += 1;
  return id;
}

function genOrderNo(store) {
  store.orderSeq += 1;
  const date = new Date();
  const ymd = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `SY${ymd}${String(store.orderSeq).slice(-4)}`;
}

function genQrToken(orderNo) {
  return `QR_${orderNo}_${Date.now()}`;
}

function buildSummary(payload) {
  const parts = [payload.sample_name, payload.batch_no].filter(Boolean);
  return parts.join(' / ') || '送样单';
}


const STORAGE_KEY = 'sample_transfer_mock';

export function mockCreateOrder(payload) {
  const store = load();
  const user = getCurrentUser();
  const orderNo = genOrderNo(store);
  const order = {
    id: nextId(store),
    order_no: orderNo,
    supplier: payload.supplier || '',
    transport_date: payload.transport_date || '',
    contact_name: payload.contact_name || user.name,
    contact_dept: payload.contact_dept || '',
    contact_email: payload.contact_email || user.email || '',
    transport_conditions: payload.transport_conditions || [],
    transport_condition_other: payload.transport_condition_other || '',
    batch_no: payload.batch_no || '',
    sample_name: payload.sample_name || '',
    concentration: payload.concentration || '',
    specification: payload.specification || '',
    storage_condition: payload.storage_condition || '',
    quantity: payload.quantity || '',
    remark: payload.remark || '',
    sample_info: buildSummary(payload),
    sender_id: user.user_id,
    sender_name: user.name,
    send_dept_id: 'dept_prod',
    send_dept_name: '生产部',
    receive_dept_id: payload.receive_dept_id,
    receive_dept_name: payload.receive_dept_name,
    receiver_id: null,
    receiver_name: null,
    receiver_date: null,
    sample_photos: payload.sample_photos || [],
    qr_code_token: genQrToken(orderNo),
    sender_signature: null,
    sender_sign_date: null,
    sender_sign_time: null,
    send_time: null,
    send_confirmed_at: null,
    sample_match: null,
    receive_comment: null,
    receive_photos: [],
    received_at: null,
    status: 0,
    created_at: new Date().toISOString(),
  };
  store.orders.unshift(order);
  save(store);
  return order;
}

export function mockUpdateOrder(orderId, payload) {
  const store = load();
  const order = store.orders.find((o) => o.id === Number(orderId));
  if (!order) throw new Error('Order not found');
  if (order.status >= 2) throw new Error('已签收不可修改');
  Object.assign(order, payload);
  if (payload.sample_name || payload.batch_no) {
    order.sample_info = buildSummary(order);
  }
  save(store);
  return order;
}

export function mockListOrders(filters = {}) {
  const store = load();
  const user = getCurrentUser();
  let list = store.orders.slice();
  if (filters.view === 'mine') {
    list = list.filter(
      (o) => o.sender_id === user.user_id || o.receiver_id === user.user_id
    );
  } else if (filters.view === 'dept') {
    list = list.filter(
      (o) =>
        o.send_dept_id === user.dept_id ||
        o.receive_dept_id === user.dept_id
    );
  }
  if (filters.status != null && filters.status !== '') {
    list = list.filter((o) => o.status === Number(filters.status));
  }
  return list;
}

export function mockGetOrder(idOrToken) {
  const store = load();
  const order =
    store.orders.find((o) => o.id === Number(idOrToken)) ||
    store.orders.find((o) => o.order_no === idOrToken) ||
    store.orders.find((o) => o.qr_code_token === idOrToken);
  if (!order) return null;
  const revisions = store.revisions.filter((r) => r.order_id === order.id);
  return { ...order, revisions };
}

export function mockConfirmSend(orderId, payload) {
  const store = load();
  const order = store.orders.find((o) => o.id === Number(orderId));
  if (!order) throw new Error('Order not found');
  if (order.status !== 0) throw new Error('当前状态不可发起送样');
  order.send_time = payload.send_time;
  order.send_confirmed_at = new Date().toISOString();
  order.sample_match = payload.sample_match;
  order.sender_signature = payload.sender_signature || order.sender_name;
  order.sender_sign_date = payload.sender_sign_date || payload.send_time.split(' ')[0];
  order.sender_sign_time = payload.sender_sign_time || payload.send_time;
  order.status = 1;
  if (payload.sample_photos) {
    order.sample_photos = [...(order.sample_photos || []), ...payload.sample_photos];
  }
  save(store);
  return order;
}

export function mockReceiveOrder(tokenOrId, payload) {
  const store = load();
  const user = getCurrentUser();
  const order =
    store.orders.find((o) => o.qr_code_token === tokenOrId) ||
    store.orders.find((o) => o.order_no === tokenOrId) ||
    store.orders.find((o) => o.id === Number(tokenOrId));
  if (!order) throw new Error('未找到送样单');
  if (order.status !== 1) throw new Error('该单尚未送样或已签收');
  if (order.receive_dept_id !== user.dept_id) {
    throw new Error('您不属于指定接收部门，无法签收');
  }
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  order.receiver_id = user.user_id;
  order.receiver_name = payload.receiver_name || user.name;
  order.receiver_date = payload.receiver_date || dateStr;
  order.receive_comment = payload.receive_comment || '';
  order.receive_photos = payload.receive_photos || [];
  order.received_at = now.toISOString();
  order.status = 2;
  save(store);
  return order;
}

export function mockAddRevision(orderId, payload) {
  const store = load();
  const order = store.orders.find((o) => o.id === Number(orderId));
  if (!order) throw new Error('Order not found');
  if (order.status < 2) throw new Error('签收后方可修订');
  const record = {
    id: nextId(store),
    order_id: order.id,
    content: payload.content,
    attachment_urls: payload.attachment_urls || [],
    reviewer_id: payload.reviewer_id,
    reviewer_name: payload.reviewer_name,
    reviewed_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
  };
  store.revisions.unshift(record);
  save(store);
  return record;
}

export function mockArchiveOrder(orderId) {
  const store = load();
  const order = store.orders.find((o) => o.id === Number(orderId));
  if (!order) throw new Error('Order not found');
  order.status = 3;
  save(store);
  return order;
}
