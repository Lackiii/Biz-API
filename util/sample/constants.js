/** 送样单状态 */
export const ORDER_STATUS = {
  SUBMITTED: 0,
  SENT: 1,
  RECEIVED: 2,
  ARCHIVED: 3,
};

export const ORDER_STATUS_LABEL = {
  [ORDER_STATUS.SUBMITTED]: '已提交',
  [ORDER_STATUS.SENT]: '已送样',
  [ORDER_STATUS.RECEIVED]: '已签收',
  [ORDER_STATUS.ARCHIVED]: '已归档',
};

/** 运输条件选项 */
export const TRANSPORT_CONDITIONS = ['冰袋', '干冰', '室温', '其他'];

/** 工作流入口 */
export const WORKFLOW_ACTIONS = [
  {
    key: 'create',
    title: '新建送样单',
    subtitle: '填写样品信息',
    page: '/page/sample/pages/create/index',
    icon: '/image/biz_grid.png',
  },
  {
    key: 'send',
    title: '发起送样',
    subtitle: '确认送样时间',
    page: '/page/sample/pages/send/index',
    icon: '/image/biz_list.png',
  },
  {
    key: 'receive',
    title: '扫码签收',
    subtitle: '接收部门确认',
    page: '/page/sample/pages/receive/index',
    icon: '/image/biz_collapse.png',
  },
  {
    key: 'list',
    title: '送样清单',
    subtitle: '个人/部门视图',
    page: '/page/sample/pages/list/index',
    icon: '/image/biz_tag.png',
  },
];

/** 模拟接收部门列表 */
export const RECEIVE_DEPTS = [
  { dept_id: 'dept_qc', dept_name: 'QC 检测中心' },
  { dept_id: 'dept_rd', dept_name: '研发分析部' },
  { dept_id: 'dept_lims', dept_name: 'LIMS 实验室' },
];

/** 接收备注最大长度 */
export const COMMENT_MAX_LENGTH = 255;

/** 格式化运输条件展示 */
export function formatTransportLabel(conditions, other) {
  if (!conditions || !conditions.length) return '';
  const list = conditions.slice();
  if (list.indexOf('其他') >= 0 && other) {
    const idx = list.indexOf('其他');
    list[idx] = `其他(${other})`;
  }
  return list.join('、');
}
