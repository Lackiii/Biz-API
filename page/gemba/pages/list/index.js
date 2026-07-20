import { SESSION_STATUS_LABEL } from '/util/gemba/constants';
import { listPlans } from '/util/gemba/api';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    sessions: [],
  },
  onShow() {
    this.loadList();
  },
  loadList() {
    dd.showLoading({ content: '加载中...' });
    listPlans({ page: 1, page_size: 50 })
      .then((res) => {
        dd.hideLoading();
        const sessions = (res.items || []).map((s) => ({
          ...s,
          statusLabel: SESSION_STATUS_LABEL[s.status] || s.status,
        }));
        this.setData({ sessions });
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ sessions: [] });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '加载失败') });
      });
  },
  openDetail(e) {
    const { id } = e.currentTarget.dataset;
    dd.navigateTo({ url: `/page/gemba/pages/detail/index?id=${id}` });
  },
});
