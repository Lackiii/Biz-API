import { ORDER_STATUS_LABEL, formatTransportLabel } from '/util/sample/constants';
import {
  mockGetOrder,
  mockAddRevision,
  mockArchiveOrder,
} from '/util/sample/mock';

Page({
  data: {
    order: null,
    revisions: [],
    showRevision: false,
    revisionContent: '',
    reviewer: null,
  },
  onLoad(query) {
    if (query.id) this.loadOrder(query.id);
  },
  onShow() {
    if (this.data.order) this.loadOrder(this.data.order.id);
  },
  loadOrder(id) {
    const data = mockGetOrder(id);
    if (!data) {
      dd.showToast({ content: '单据不存在' });
      return;
    }
    const { revisions, ...order } = data;
    this.setData({
      order: {
        ...order,
        statusLabel: ORDER_STATUS_LABEL[order.status] || '',
        transportLabel: formatTransportLabel(
          order.transport_conditions,
          order.transport_condition_other
        ),
        locked: order.status >= 2,
      },
      revisions: revisions || [],
    });
  },
  toggleRevision() {
    this.setData({ showRevision: !this.data.showRevision });
  },
  onRevisionInput(e) {
    this.setData({ revisionContent: e.detail.value });
  },
  chooseReviewer() {
    dd.chooseContact({
      chooseType: 'single',
      success: (res) => {
        const user = (res.users && res.users[0]) || res;
        this.setData({
          reviewer: {
            user_id: user.userId || user.emplId || user.name,
            name: user.name,
          },
        });
      },
    });
  },
  submitRevision() {
    const { order, revisionContent, reviewer } = this.data;
    if (!revisionContent.trim()) {
      dd.showToast({ content: '请填写修订内容' });
      return;
    }
    if (!reviewer) {
      dd.showToast({ content: '请选择第二人确认' });
      return;
    }
    mockAddRevision(order.id, {
      content: revisionContent.trim(),
      reviewer_id: reviewer.user_id,
      reviewer_name: reviewer.name,
    });
    dd.showToast({ content: '修订已记录，待审核确认' });
    this.setData({ revisionContent: '', reviewer: null, showRevision: false });
    this.loadOrder(order.id);
  },
  archive() {
    const { order } = this.data;
    dd.confirm({
      title: '归档确认',
      content: '归档后数据将备份，是否继续？',
      success: (res) => {
        if (res.confirm) {
          mockArchiveOrder(order.id);
          dd.showToast({ content: '已归档' });
          this.loadOrder(order.id);
        }
      },
    });
  },
  printPdf() {
    dd.showToast({ content: 'PDF 导出功能待对接后端 Weasyprint' });
  },
  goSend() {
    dd.navigateTo({ url: '/page/sample/pages/send/index' });
  },
});
