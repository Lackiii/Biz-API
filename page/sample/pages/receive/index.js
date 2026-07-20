import { COMMENT_MAX_LENGTH } from '/util/sample/constants';
import { receiveOrder } from '/util/sample/api';
import { getCurrentUser } from '/util/user';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    scanToken: '',
    comment: '',
    receiverName: '',
    receiverDate: '',
    receivePhotos: [],
    commentLen: 0,
    submitting: false,
  },
  onLoad() {
    const user = getCurrentUser();
    const d = new Date();
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    this.setData({
      receiverName: user.name,
      receiverDate: dateStr,
    });
  },
  scanCode() {
    dd.scan({
      type: 'qr',
      success: (res) => {
        this.setData({ scanToken: res.code });
      },
    });
  },
  onTokenInput(e) {
    this.setData({ scanToken: e.detail.value });
  },
  onReceiverInput(e) {
    this.setData({ receiverName: e.detail.value });
  },
  pickReceiverDate() {
    dd.datePicker({
      format: 'yyyy-MM-dd',
      currentDate: this.data.receiverDate,
      success: (res) => {
        this.setData({ receiverDate: res.date });
      },
    });
  },
  onCommentInput(e) {
    const comment = e.detail.value.slice(0, COMMENT_MAX_LENGTH);
    this.setData({ comment, commentLen: comment.length });
  },
  choosePhotos() {
    dd.chooseImage({
      sourceType: ['camera', 'album'],
      count: 9,
      success: (res) => {
        const paths = res.filePaths || res.apFilePaths || [];
        this.setData({ receivePhotos: [...this.data.receivePhotos, ...paths] });
      },
    });
  },
  submit() {
    const { scanToken, receiverName, submitting } = this.data;
    if (submitting) return;
    if (!scanToken.trim()) {
      dd.showToast({ content: '请输入或扫描交接单编号' });
      return;
    }
    if (!receiverName.trim()) {
      dd.showToast({ content: '请填写接收人' });
      return;
    }
    dd.confirm({
      title: '确认签收',
      content: '签收后单据将锁定，是否继续？',
      success: (res) => {
        if (!res.confirm) return;
        this.setData({ submitting: true });
        dd.showLoading({ content: '签收中...' });
        receiveOrder({ qr_token: scanToken.trim() })
          .then((data) => {
            dd.hideLoading();
            this.setData({ submitting: false });
            dd.showToast({ content: '部门签收成功' });
            const orderId = data && data.id;
            setTimeout(() => {
              if (orderId) {
                dd.redirectTo({ url: `/page/sample/pages/detail/index?id=${orderId}` });
              } else {
                dd.navigateBack();
              }
            }, 800);
          })
          .catch((err) => {
            dd.hideLoading();
            this.setData({ submitting: false });
            dd.showToast({ type: 'fail', content: getErrorMessage(err, '签收失败') });
          });
      },
    });
  },
});
