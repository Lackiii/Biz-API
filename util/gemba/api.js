/**
 * Gemba REST 客户端 — 对齐 MVP Backend API（/api/v1/gemba/*）
 */
import { API_BASE_URL } from '/util/config';
import { request, buildQuery } from '/util/request';
import { uploadImages } from '/util/file';
import { getCurrentUser } from '/util/user';

// ---------- 展示层归一化（兼容现有 AXML 字段） ----------

export function normalizePlan(plan) {
  if (!plan) return null;
  const participants = plan.participants || [];
  const initiator = participants.find(
    (p) => p.dingtalk_userid === plan.initiator_id || p.user_id === plan.initiator_id
  );
  return {
    ...plan,
    initiate_date: plan.scheduled_date || plan.initiate_date || '',
    themes: plan.topics || plan.themes || [],
    initiator_name: plan.initiator_name || (initiator && initiator.name) || plan.initiator_id || '',
    issue_count: plan.issue_count != null ? plan.issue_count : (plan.issues || []).length,
  };
}

export function normalizeIssue(issue) {
  if (!issue) return null;
  const deadline = issue.deadline_at || issue.deadline || '';
  return {
    ...issue,
    session_id: issue.plan_id || issue.session_id,
    plan_id: issue.plan_id || issue.session_id,
    title: issue.title || '',
    description: issue.description || issue.title || '',
    issue_type: issue.category || issue.issue_type || issue.title || '其他',
    evidence_urls: issue.image_urls || issue.evidence_urls || [],
    owner_name: issue.owner_name || issue.owner_id || '',
    deadline: typeof deadline === 'string' ? deadline.slice(0, 10) : '',
    deadline_at: issue.deadline_at || '',
    is_escalated: issue.status === 'ESCALATED' || !!issue.is_escalated,
  };
}

function normalizePaged(data, itemMapper) {
  if (Array.isArray(data)) {
    return { items: data.map(itemMapper), meta: { page: 1, page_size: data.length, total: data.length } };
  }
  const items = ((data && data.items) || []).map(itemMapper);
  return {
    items,
    meta: (data && data.meta) || { page: 1, page_size: items.length, total: items.length },
  };
}

function collectMyIds(user) {
  if (!user) return [];
  return [user.user_id, user.dingtalk_userid, user.userid, user.id]
    .filter((v) => v != null && String(v) !== '')
    .map(String);
}

function idEquals(a, b) {
  if (a == null || b == null || a === '' || b === '') return false;
  return String(a) === String(b);
}

/**
 * 是否与我相关：我发起 / 我是参与人 / 我是问题责任人
 */
export function isPlanRelatedToMe(plan, user) {
  const me = user || getCurrentUser();
  if (!plan || !me) return false;
  const myIds = collectMyIds(me);
  const myName = (me.name || '').trim();

  if (myIds.some((id) => idEquals(plan.initiator_id, id) || idEquals(plan.created_by, id))) {
    return true;
  }
  if (myName && plan.initiator_name && String(plan.initiator_name).trim() === myName) {
    return true;
  }

  const participants = plan.participants || [];
  for (let i = 0; i < participants.length; i += 1) {
    const p = participants[i] || {};
    const pid = p.user_id || p.dingtalk_userid || p.userid || p.id;
    if (myIds.some((id) => idEquals(pid, id))) return true;
    if (myName && p.name && String(p.name).trim() === myName) return true;
  }

  const participantIds = plan.participant_ids || [];
  if (participantIds.some((pid) => myIds.some((id) => idEquals(pid, id)))) {
    return true;
  }

  const issues = plan.issues || [];
  for (let i = 0; i < issues.length; i += 1) {
    const issue = issues[i] || {};
    if (myIds.some((id) => idEquals(issue.owner_id, id))) return true;
  }

  return false;
}

export function filterPlansRelatedToMe(plans, user) {
  return (plans || []).filter((p) => isPlanRelatedToMe(p, user));
}

// ---------- Plans ----------

export function createPlan(payload) {
  return request({ url: '/gemba/plans', method: 'POST', data: payload }).then(normalizePlan);
}

/**
 * 拉取计划列表。默认只返回与当前用户相关的记录（发起人/参与人/问题责任人）。
 * 传入 related_only: false 可关闭前端过滤（一般不需要）。
 */
export function listPlans(params = {}) {
  const { related_only = true, ...query } = params;
  return request({ url: `/gemba/plans${buildQuery(query)}` }).then((data) => {
    const paged = normalizePaged(data, normalizePlan);
    if (related_only === false) return paged;
    const items = filterPlansRelatedToMe(paged.items);
    return {
      items,
      meta: Object.assign({}, paged.meta, { total: items.length }),
    };
  });
}

export function getPlan(planId) {
  return request({ url: `/gemba/plans/${planId}` }).then(normalizePlan);
}

export function updatePlan(planId, payload) {
  return request({ url: `/gemba/plans/${planId}`, method: 'PUT', data: payload }).then(normalizePlan);
}

export function launchPlan(planId) {
  return request({ url: `/gemba/plans/${planId}/launch`, method: 'POST' }).then(normalizePlan);
}

export function completePlan(planId) {
  return request({ url: `/gemba/plans/${planId}/complete`, method: 'POST' }).then(normalizePlan);
}

// ---------- Issues ----------

export function createIssue(payload) {
  return request({ url: '/gemba/issues', method: 'POST', data: payload }).then(normalizeIssue);
}

export function listIssues(params = {}) {
  return request({ url: `/gemba/issues${buildQuery(params)}` }).then((data) =>
    normalizePaged(data, normalizeIssue)
  );
}

export function getIssue(issueId) {
  return request({ url: `/gemba/issues/${issueId}` }).then(normalizeIssue);
}

export function updateIssue(issueId, payload) {
  return request({ url: `/gemba/issues/${issueId}`, method: 'PUT', data: payload }).then(normalizeIssue);
}

export function updateIssueStatus(issueId, payload) {
  return request({
    url: `/gemba/issues/${issueId}/status`,
    method: 'POST',
    data: payload,
  }).then(normalizeIssue);
}

export function transferIssue(issueId, payload) {
  return request({
    url: `/gemba/issues/${issueId}/transfer`,
    method: 'POST',
    data: payload,
  }).then(normalizeIssue);
}

export function escalateIssue(issueId, payload) {
  return request({
    url: `/gemba/issues/${issueId}/escalate`,
    method: 'POST',
    data: payload,
  }).then(normalizeIssue);
}

export function addTracking(issueId, payload) {
  return request({
    url: `/gemba/issues/${issueId}/tracking`,
    method: 'POST',
    data: payload,
  });
}

export function listTracking(issueId) {
  return request({ url: `/gemba/issues/${issueId}/tracking` });
}

export function addEvidence(issueId, payload) {
  return request({
    url: `/gemba/issues/${issueId}/evidence`,
    method: 'POST',
    data: payload,
  });
}

export function deleteEvidence(issueId, evidenceId) {
  return request({
    url: `/gemba/issues/${issueId}/evidence/${evidenceId}`,
    method: 'DELETE',
  });
}

// ---------- My Tasks ----------

export function listMyTasks(params = {}) {
  return request({ url: `/gemba/my-tasks${buildQuery(params)}` }).then((data) =>
    normalizePaged(data, normalizeIssue)
  );
}

export function acceptMyTask(issueId) {
  return request({ url: `/gemba/my-tasks/${issueId}/accept`, method: 'PUT' }).then(normalizeIssue);
}

export function requestSupport(issueId, payload) {
  return request({
    url: `/gemba/my-tasks/${issueId}/support`,
    method: 'POST',
    data: payload,
  }).then(normalizeIssue);
}

// ---------- Templates ----------

export function createTemplate(payload) {
  return request({ url: '/gemba/templates', method: 'POST', data: payload });
}

export function listTemplates() {
  return request({ url: '/gemba/templates' });
}

export function updateTemplate(templateId, payload) {
  return request({ url: `/gemba/templates/${templateId}`, method: 'PUT', data: payload });
}

export function deleteTemplate(templateId) {
  return request({ url: `/gemba/templates/${templateId}`, method: 'DELETE' });
}

// ---------- Export / Stats / Categories ----------

export function getStats(params = {}) {
  return request({ url: `/gemba/stats${buildQuery(params)}` });
}

export function listCategories() {
  return request({ url: '/gemba/categories' });
}

/** 导出 Excel 下载地址（需自行带 Token 下载） */
export function getExportUrl(params = {}) {
  return `${API_BASE_URL}/gemba/export${buildQuery(params)}`;
}

// ---------- 业务组合 ----------

/** 发起计划：创建并 LAUNCH */
export function createAndLaunchPlan({
  title,
  initiator_id,
  initiator_name,
  department_id,
  department_name,
  area,
  scheduled_date,
  topics,
  participant_ids,
  template_id = null,
}) {
  return createPlan({
    title: title || `${scheduled_date || ''} ${area || ''} Gemba`.trim(),
    initiator_id,
    initiator_name,
    department_id,
    department_name,
    area,
    scheduled_date,
    topics: topics || [],
    participant_ids: participant_ids || [],
    template_id,
    is_periodic: false,
    periodic_config: null,
    submit_action: 'LAUNCH',
  });
}

/** 创建问题：本地图先上传再提交 */
export async function createIssueWithImages(payload, localImagePaths = []) {
  const image_urls = await uploadImages(localImagePaths);
  const title =
    payload.title ||
    (payload.description ? String(payload.description).slice(0, 40) : '现场问题');
  return createIssue({
    plan_id: payload.plan_id,
    source: payload.source || 'GEMBA_PLAN',
    title,
    description: payload.description || '',
    category: payload.category || payload.issue_type || null,
    severity: payload.severity || 'MEDIUM',
    owner_id: payload.owner_id,
    deadline_at: payload.deadline_at || (payload.deadline ? `${payload.deadline}T18:00:00+08:00` : null),
    image_urls,
  });
}

/** 跟踪记录：本地图先上传；可选同时 escalate */
export async function addTrackingWithImages(issueId, payload, localImagePaths = []) {
  const evidence_urls = await uploadImages(localImagePaths);
  const record = await addTracking(issueId, {
    description: payload.description || payload.title || '',
    evidence_urls,
    is_escalated: !!payload.is_escalated,
    escalate_to: payload.escalate_to || null,
    escalate_reason: payload.escalate_reason || payload.escalation_note || null,
    support_request: payload.support_request || payload.follow_up_note || null,
  });

  if (payload.is_escalated && payload.escalate_to) {
    await escalateIssue(issueId, {
      escalate_to: payload.escalate_to,
      reason: payload.escalate_reason || payload.escalation_note || '需要升级处理',
    });
  }

  return record;
}

// 兼容旧命名（页面逐步切换）
export const createSession = createAndLaunchPlan;
export const listSessions = listPlans;
export const getSession = getPlan;
export const closeSession = completePlan;
export const uploadFile = (filePath) => uploadImages([filePath]).then((urls) => ({ url: urls[0] }));
