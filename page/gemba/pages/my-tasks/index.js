import { ISSUE_STATUS_LABEL } from '/util/gemba/constants';
import { listMyTasks, acceptMyTask } from '/util/gemba/api';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    tasks: [],
  },
  onShow() {
    this.loadTasks();
  },
  loadTasks() {
    dd.showLoading({ content: '加载中...' });
    listMyTasks({ page: 1, page_size: 50 })
      .then((res) => {
        dd.hideLoading();
        const tasks = (res.items || []).map((t) => ({
          ...t,
          statusLabel: ISSUE_STATUS_LABEL[t.status] || t.status,
        }));
        this.setData({ tasks });
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ tasks: [] });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '加载失败') });
      });
  },
  acceptTask(e) {
    const { id } = e.currentTarget.dataset;
    acceptMyTask(id)
      .then(() => {
        dd.showToast({ content: '已接受任务' });
        this.loadTasks();
      })
      .catch((err) => {
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '接受失败') });
      });
  },
  goTracking() {
    dd.navigateTo({ url: '/page/gemba/pages/tracking/index' });
  },
});
