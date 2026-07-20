import { WORKFLOW_ACTIONS } from '/util/sample/constants';
import { mockListOrders } from '/util/sample/mock';
import { getUser, isLoggedIn, login } from '/util/auth';

Page({
  data: {
    actions: WORKFLOW_ACTIONS,
    recentOrders: [],
    userName: '',
    userDept: '',
    loggedIn: false,
    authMock: false,
  },
  onShow() {
    this.refreshUser();
    const recentOrders = mockListOrders({ view: 'dept' }).slice(0, 5);
    this.setData({ recentOrders });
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
  onRetryLogin() {
    dd.showLoading({ content: '登录中...' });
    login({ force: true })
      .then((auth) => {
        dd.hideLoading();
        this.refreshUser();
        const name = (auth.user_info && auth.user_info.name) || '';
        dd.showToast({ type: 'success', content: name ? `已登录：${name}` : '登录成功' });
      })
      .catch((err) => {
        dd.hideLoading();
        this.refreshUser();
        dd.alert({
          title: '登录失败',
          content: (err && err.message) || '请检查后端、API 地址与钉钉可信域名',
        });
      });
  },
  onActionTap(e) {
    dd.navigateTo({ url: e.currentTarget.dataset.page });
  },
  openDetail(e) {
    const { id } = e.currentTarget.dataset;
    dd.navigateTo({ url: `/page/sample/pages/detail/index?id=${id}` });
  },
});
