import { SESSION_STATUS_LABEL, ISSUE_STATUS_LABEL } from '/util/gemba/constants';
import { getPlan, listIssues } from '/util/gemba/api';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    session: null,
    issues: [],
  },
  onLoad(query) {
    if (query.id) {
      this.loadSession(query.id);
    }
  },
  onShow() {
    if (this.data.session && this.data.session.id) {
      this.loadSession(this.data.session.id);
    }
  },
  loadSession(id) {
    dd.showLoading({ content: '加载中...' });
    Promise.all([getPlan(id), listIssues({ plan_id: id, page: 1, page_size: 100 })])
      .then(([session, issueRes]) => {
        dd.hideLoading();
        this.setData({
          session: {
            ...session,
            statusLabel: SESSION_STATUS_LABEL[session.status] || session.status,
          },
          issues: (issueRes.items || []).map((i) => ({
            ...i,
            statusLabel: ISSUE_STATUS_LABEL[i.status] || i.status,
          })),
        });
      })
      .catch((err) => {
        dd.hideLoading();
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '记录不存在') });
      });
  },
  goOnsite() {
    dd.navigateTo({ url: `/page/gemba/pages/onsite/index?sessionId=${this.data.session.id}` });
  },
});
