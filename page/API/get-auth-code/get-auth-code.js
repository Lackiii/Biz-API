import { login, getUser, isLoggedIn, getAuth, getCorpId } from '/util/auth';

Page({
  data: {
    loggedIn: false,
    userName: '',
    userId: '',
    unionId: '',
    corpId: '',
    authMock: false,
  },
  onShow() {
    this.syncStatus();
  },
  syncStatus() {
    const user = getUser();
    const auth = getAuth();
    this.setData({
      loggedIn: isLoggedIn(),
      userName: (user && user.name) || '',
      userId: (user && user.user_id) || '',
      unionId: (user && user.union_id) || '',
      corpId: (auth && auth.corp_id) || getCorpId() || '',
      authMock: !!(auth && auth.mock),
    });
  },
  getAuthCode() {
    login({ force: true })
      .then((auth) => {
        const u = auth.user_info || {};
        this.syncStatus();
        dd.alert({
          title: '免登成功',
          content: [
            `corpId：${auth.corp_id || getCorpId() || '-'}`,
            `姓名：${u.name || '-'}`,
            `userId：${u.user_id || '-'}`,
            `unionId：${u.union_id || '-'}`,
            auth.mock ? '\n（演示模式，请配置后端 Client ID/Secret）' : '',
          ].join('\n'),
        });
      })
      .catch((err) => {
        dd.alert({
          title: '免登失败',
          content: (err && err.errorMessage) || (err && err.message) || '请检查 HTTP 可信域名与后端服务',
        });
      });
  },
});
