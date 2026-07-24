import lifecycle from '/util/lifecycle';
import { WORKFLOW_STAGES } from '/util/gemba/constants';
import { listPlans } from '/util/gemba/api';
import { getUser, isLoggedIn, login } from '/util/auth';
import { getErrorMessage } from '/util/request';

Page({
  ...lifecycle,
  data: {
    pageName: 'gemba/index',
    stages: WORKFLOW_STAGES,
    recentSessions: [],
    userName: '',
    userDept: '',
    loggedIn: false,
    authMock: false,
  },
  onShow() {
    this.refreshUser();
    this.loadRecent();
  },
  refreshUser() {
    const user = getUser();
    let authMock = false;
    try {
      const raw = dd.getStorageSync({ key: 'ioffice_auth' });
      if (raw.data) authMock = !!JSON.parse(raw.data).mock;
    } catch (e) {
      // ignore
    }
    this.setData({
      loggedIn: isLoggedIn(),
      userName: (user && user.name) || '未登录',
      userDept: (user && user.dept_name) || '',
      authMock,
    });
  },
  loadRecent() {
    if (!isLoggedIn()) {
      this.setData({ recentSessions: [] });
      return;
    }
    listPlans({ page: 1, page_size: 50 })
      .then((res) => {
        this.setData({ recentSessions: (res.items || []).slice(0, 5) });
      })
      .catch((err) => {
        console.warn('[gemba/index] listPlans', err);
        this.setData({ recentSessions: [] });
      });
  },
  onRetryLogin() {
    dd.showLoading({ content: '登录中...' });
    login({ force: true })
      .then((auth) => {
        dd.hideLoading();
        this.refreshUser();
        this.loadRecent();
        const name = (auth.user_info && auth.user_info.name) || '';
        dd.showToast({ type: 'success', content: name ? `已登录：${name}` : '登录成功' });
      })
      .catch((err) => {
        dd.hideLoading();
        this.refreshUser();
        dd.alert({
          title: '登录失败',
          content: getErrorMessage(err, '请检查后端、API 地址与钉钉可信域名'),
        });
      });
  },
  onStageTap(e) {
    const { page } = e.currentTarget.dataset;
    dd.navigateTo({ url: page });
  },
  goMyTasks() {
    dd.navigateTo({ url: '/page/gemba/pages/my-tasks/index' });
  },
  goSessionList() {
    dd.navigateTo({ url: '/page/gemba/pages/list/index' });
  },
  openSession(e) {
    const { id } = e.currentTarget.dataset;
    dd.navigateTo({ url: `/page/gemba/pages/detail/index?id=${id}` });
  },
});
