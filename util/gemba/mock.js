/**
 * 本地 Mock 存储，后端未就绪时可独立演示流程。
 * 数据结构与 backend/schemas/gemba.py 保持一致。
 */
import { getCurrentUser } from '/util/user';

export { getCurrentUser };

const STORAGE_KEY = 'gemba_mock_data';

function load() {
  try {
    const res = dd.getStorageSync({ key: STORAGE_KEY });
    if (res.data) {
      return JSON.parse(res.data);
    }
  } catch (e) {
    // ignore
  }
  return { sessions: [], issues: [], tracking: [], nextId: 1 };
}

function save(data) {
  dd.setStorageSync({ key: STORAGE_KEY, data: JSON.stringify(data) });
}

function nextId(store) {
  const id = store.nextId;
  store.nextId += 1;
  return id;
}


export function mockCreateSession(payload) {
  const store = load();
  const user = getCurrentUser();
  const session = {
    id: nextId(store),
    initiator_id: payload.initiator_id || user.user_id,
    initiator_name: payload.initiator_name || user.name,
    department_id: payload.department_id || user.dept_id,
    department_name: payload.department_name || user.dept_name,
    initiate_date: payload.initiate_date,
    themes: payload.themes || [],
    participants: payload.participants || [],
    area: payload.area || '',
    status: 'INITIATED',
    created_at: new Date().toISOString(),
  };
  store.sessions.unshift(session);
  save(store);
  return session;
}

export function mockListSessions(filters = {}) {
  const store = load();
  let list = store.sessions.slice();
  if (filters.status) {
    list = list.filter((s) => s.status === filters.status);
  }
  if (filters.department_id) {
    list = list.filter((s) => s.department_id === filters.department_id);
  }
  return list;
}

export function mockGetSession(sessionId) {
  const store = load();
  const session = store.sessions.find((s) => s.id === Number(sessionId));
  if (!session) return null;
  const issues = store.issues.filter((i) => i.session_id === session.id);
  return { ...session, issues };
}

export function mockCreateIssue(sessionId, payload) {
  const store = load();
  const session = store.sessions.find((s) => s.id === Number(sessionId));
  if (!session) throw new Error('Session not found');

  const issue = {
    id: nextId(store),
    session_id: session.id,
    description: payload.description,
    issue_type: payload.issue_type || '其他',
    evidence_urls: payload.evidence_urls || [],
    owner_id: payload.owner_id,
    owner_name: payload.owner_name,
    deadline: payload.deadline,
    status: 'TODO',
    is_escalated: false,
    created_at: new Date().toISOString(),
  };
  store.issues.unshift(issue);
  session.status = 'ONSITE';
  save(store);
  return issue;
}

export function mockListMyTasks(userId) {
  const store = load();
  const uid = userId || getCurrentUser().user_id;
  return store.issues.filter((i) => i.owner_id === uid);
}

/** 有问题记录的 Gemba 会话（Tracking 关联选择用） */
export function mockListSessionsForTracking() {
  const store = load();
  return store.sessions
    .filter((s) => store.issues.some((i) => i.session_id === s.id))
    .map((s) => {
      const issueCount = store.issues.filter((i) => i.session_id === s.id).length;
      return {
        ...s,
        label: `${s.area || '未命名'} · ${s.initiate_date}（${issueCount} 个问题）`,
      };
    });
}

/** 指定 Gemba 下的问题列表 */
export function mockListIssuesBySession(sessionId) {
  const store = load();
  const sid = Number(sessionId);
  return store.issues
    .filter((i) => i.session_id === sid)
    .map((i) => ({
      ...i,
      label: `${i.issue_type || '问题'}：${i.description}`,
    }));
}

export function mockAddTracking(issueId, payload) {
  const store = load();
  const issue = store.issues.find((i) => i.id === Number(issueId));
  if (!issue) throw new Error('Issue not found');

  const record = {
    id: nextId(store),
    issue_id: issue.id,
    title: payload.title,
    rectification_evidence_urls: payload.rectification_evidence_urls || [],
    escalation_note: payload.escalation_note || '',
    escalated_to: payload.escalated_to || '',
    follow_up_note: payload.follow_up_note || '',
    created_at: new Date().toISOString(),
  };
  store.tracking.unshift(record);
  issue.status = payload.escalation_note ? 'ESCALATED' : 'IN_PROGRESS';
  issue.is_escalated = !!payload.escalation_note;

  const session = store.sessions.find((s) => s.id === issue.session_id);
  if (session) session.status = 'TRACKING';
  save(store);
  return record;
}

export function mockCloseSession(sessionId) {
  const store = load();
  const session = store.sessions.find((s) => s.id === Number(sessionId));
  if (!session) throw new Error('Session not found');
  session.status = 'CLOSED';
  save(store);
  return session;
}

export function mockExportSessions(filters = {}) {
  const sessions = mockListSessions(filters);
  const store = load();
  return sessions.map((s) => ({
    ...s,
    issues: store.issues.filter((i) => i.session_id === s.id),
    tracking: store.tracking.filter((t) => {
      const issue = store.issues.find((i) => i.id === t.issue_id);
      return issue && issue.session_id === s.id;
    }),
  }));
}
