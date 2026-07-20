import { ORDER_STATUS_LABEL } from '/util/sample/constants';
import { mockListOrders } from '/util/sample/mock';

Page({
  data: {
    view: 'mine',
    orders: [],
  },
  onShow() {
    this.loadList();
  },
  loadList() {
    const orders = mockListOrders({ view: this.data.view }).map((o) => ({
      ...o,
      statusLabel: ORDER_STATUS_LABEL[o.status] || '',
    }));
    this.setData({ orders });
  },
  switchView(e) {
    this.setData({ view: e.currentTarget.dataset.view }, () => this.loadList());
  },
  openDetail(e) {
    dd.navigateTo({ url: `/page/sample/pages/detail/index?id=${e.currentTarget.dataset.id}` });
  },
});
