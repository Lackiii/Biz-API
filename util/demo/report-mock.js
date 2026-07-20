/**
 * 送样交接单 PDF 导出 — Mock JSON（模拟后端 GET /sample/orders/:id 完整响应）
 */
export const MOCK_SAMPLE_REPORT = {
  report_type: 'sample_transfer',
  title: '样品交接单',
  generated_at: '2026-07-10 14:30:00',
  order: {
    order_no: 'SL20260710001',
    status: '已签收',
    supplier: '无锡研发中心',
    transport_date: '2026-07-10',
    contact_name: '张三',
    contact_dept: 'QC 检测中心',
    contact_email: 'zhangsan@wuxibiologics.com',
    receive_dept_name: '生物分析部',
    project_no: 'WBP2026-001',
    sample_name: 'mAb-候选分子-A',
    batch_no: 'BATCH-20260708-01',
    quantity: '2',
    sample_unit: '支',
    sample_status: '冻存',
    packaging: '冷链泡沫箱',
    storage_condition: '-80°C',
    remark: '需全程冷链，签收后 2h 内转入冷库。',
  },
  timeline: [
    { step: '信息填报', operator: '张三', time: '2026-07-09 09:15' },
    { step: '送样发起', operator: '张三', time: '2026-07-10 08:40' },
    { step: '接收确认', operator: '李四', time: '2026-07-10 14:30' },
  ],
  revisions: [
    {
      content: '实物数量与单据一致，外包装完好。',
      reviewer_name: '王五',
      reviewed_at: '2026-07-10 14:35',
    },
  ],
};

export const MOCK_GEMBA_REPORT = {
  report_type: 'gemba_session',
  title: 'Gemba 活动报告',
  generated_at: '2026-07-10 16:00:00',
  session: {
    session_no: 'GB20260710003',
    area: '原液车间 A 线',
    initiator_name: '赵六',
    department_name: '生产部',
    initiate_date: '2026-07-10',
    status: '已关闭',
  },
  statistics: {
    issue_total: 3,
    resolved: 2,
    resolve_rate: '66.7%',
    avg_resolve_hours: 4.5,
  },
  issues: [
    {
      title: '洁净区门未完全关闭',
      owner_name: '钱七',
      status: '已完成',
      deadline: '2026-07-11',
    },
    {
      title: '工具定点摆放不规范',
      owner_name: '孙八',
      status: '整改中',
      deadline: '2026-07-12',
    },
  ],
};

export const MOCK_PRESETS = [
  { id: 'sample', label: '送样交接单', data: MOCK_SAMPLE_REPORT },
  { id: 'gemba', label: 'Gemba 报告', data: MOCK_GEMBA_REPORT },
];

export function getMockReport(presetId) {
  const item = MOCK_PRESETS.find((p) => p.id === presetId);
  return item ? JSON.parse(JSON.stringify(item.data)) : MOCK_SAMPLE_REPORT;
}
