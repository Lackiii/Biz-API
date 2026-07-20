/** Gemba 工作流状态（对齐后端 GembaPlanStatus） */
export const SESSION_STATUS = {
  DRAFT: 'DRAFT',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  // 兼容旧 UI 文案
  INITIATED: 'DRAFT',
  ONSITE: 'IN_PROGRESS',
  TRACKING: 'IN_PROGRESS',
  CLOSED: 'COMPLETED',
};

export const SESSION_STATUS_LABEL = {
  DRAFT: '草稿',
  IN_PROGRESS: '进行中',
  COMPLETED: '已结束',
};

/** 问题任务状态（对齐后端 GembaIssueStatus） */
export const ISSUE_STATUS = {
  OPEN: 'OPEN',
  IN_PROGRESS: 'IN_PROGRESS',
  RESOLVED: 'RESOLVED',
  ESCALATED: 'ESCALATED',
  CLOSED: 'CLOSED',
  // 兼容旧值
  TODO: 'OPEN',
  DONE: 'RESOLVED',
};

export const ISSUE_STATUS_LABEL = {
  OPEN: '待处理',
  IN_PROGRESS: '处理中',
  RESOLVED: '已解决',
  ESCALATED: '已升级',
  CLOSED: '已关闭',
};

/** 严重程度 */
export const SEVERITY = {
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
};

/** 预设 Gemba 主题（可下拉选择，也支持手动输入） */
export const THEME_PRESETS = [
  '5S 现场管理',
  '安全合规',
  '质量改善',
  '设备维护',
  '流程优化',
  '其他',
];

/** 预设问题类型 / 分类 */
export const ISSUE_PRESETS = [
  'Safety',
  'Quality',
  'Efficiency',
  '5S',
  '其他',
];

/** 工作流阶段导航 */
export const WORKFLOW_STAGES = [
  {
    key: 'initiate',
    title: '发起 Gemba',
    subtitle: 'Initiate Gemba',
    page: '/page/gemba/pages/initiate/index',
    icon: '/image/biz_grid.png',
  },
  {
    key: 'onsite',
    title: 'Gemba 现场',
    subtitle: 'On-site',
    page: '/page/gemba/pages/onsite/index',
    icon: '/image/biz_list.png',
  },
  {
    key: 'tracking',
    title: 'Gemba Tracking',
    subtitle: '整改跟踪',
    page: '/page/gemba/pages/tracking/index',
    icon: '/image/biz_collapse.png',
  },
  {
    key: 'end',
    title: 'Gemba 结束',
    subtitle: 'Export & Close',
    page: '/page/gemba/pages/end/index',
    icon: '/image/biz_tag.png',
  },
];
