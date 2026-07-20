import { ensureAuth, logout, getAuth, getUser, isLoggedIn } from '/util/auth';
import { AUTH_MOCK_FALLBACK } from '/util/config';

App({
  onLaunch(options) {
    console.log('App Launch', options);

    const cached = getAuth();
    if (cached && cached.mock && !AUTH_MOCK_FALLBACK) {
      logout();
      console.log('[auth] 已清除旧的 mock 登录缓存');
    }

    this.globalData.launchPromise = ensureAuth()
      .then((auth) => {
        console.log('[auth] 登录成功', auth.user_info && auth.user_info.name, auth.mock ? '(mock)' : '');
        return auth;
      })
      .catch((err) => {
        console.warn('[auth] 启动登录失败', err && err.message);
        this.globalData.hasLogin = false;
      });
  },
  onShow() {
    console.log('App Show');
  },
  onHide() {
    console.log('App Hide');
  },
  globalData: {
    hasLogin: false,
    userInfo: null,
    launchPromise: null,
  },
  waitForAuth() {
    return this.globalData.launchPromise || ensureAuth();
  },
  doLogout() {
    logout();
    this.globalData.hasLogin = false;
    this.globalData.userInfo = null;
  },
  refreshUser() {
    const user = getUser();
    this.globalData.hasLogin = isLoggedIn();
    this.globalData.userInfo = user;
    return user;
  },
});
