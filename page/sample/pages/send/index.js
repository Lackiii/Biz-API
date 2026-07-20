import { mockListOrders, mockConfirmSend, getCurrentUser } from '/util/sample/mock';

Page({
  data: {
    orders: [],
    selectedId: null,
    sendTime: '',
    senderSignature: '',
    sampleMatch: true,
    samplePhotos: [],
  },
  onShow() {
    const user = getCurrentUser();
    const orders = mockListOrders({ view: 'mine' }).filter((o) => o.status === 0);
    const now = this.formatNow();
    this.setData({
      orders,
      selectedId: orders.length ? orders[0].id : null,
      sendTime: now,
      senderSignature: user.name,
    });
  },
  formatNow() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const h = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day} ${h}:${min}`;
  },
  onOrderChange(e) {
    const idx = Number(e.detail.value);
    const order = this.data.orders[idx];
    if (order) this.setData({ selectedId: order.id });
  },
  onSignatureInput(e) {
    this.setData({ senderSignature: e.detail.value });
  },
  pickSendTime() {
    dd.datePicker({
      format: 'yyyy-MM-dd HH:mm',
      currentDate: this.data.sendTime,
      success: (res) => {
        this.setData({ sendTime: res.date });
      },
    });
  },
  toggleMatch() {
    this.setData({ sampleMatch: !this.data.sampleMatch });
  },
  choosePhotos() {
    dd.chooseImage({
      sourceType: ['camera', 'album'],
      count: 9,
      success: (res) => {
        const paths = res.filePaths || res.apFilePaths || [];
        this.setData({ samplePhotos: [...this.data.samplePhotos, ...paths] });
      },
    });
  },
  submit() {
    const { selectedId, sendTime, senderSignature, sampleMatch, samplePhotos } = this.data;
    if (!selectedId) {
      dd.showToast({ content: '暂无可送样单据' });
      return;
    }
    if (!senderSignature.trim()) {
      dd.showToast({ content: '请填写送样人签名' });
      return;
    }
    if (!sampleMatch) {
      dd.confirm({
        title: '送样与实物不一致',
        content: '请先修改送样单信息后再发起送样',
        confirmButtonText: '去修改',
        success: (res) => {
          if (res.confirm) {
            dd.navigateTo({ url: `/page/sample/pages/detail/index?id=${selectedId}` });
          }
        },
      });
      return;
    }
    try {
      mockConfirmSend(selectedId, {
        send_time: sendTime,
        sender_signature: senderSignature.trim(),
        sender_sign_date: sendTime.split(' ')[0],
        sender_sign_time: sendTime,
        sample_match: sampleMatch,
        sample_photos: samplePhotos,
      });
      dd.showToast({ content: '送样已确认，可打印交接单' });
      setTimeout(() => {
        dd.navigateTo({ url: `/page/sample/pages/detail/index?id=${selectedId}` });
      }, 800);
    } catch (err) {
      dd.showToast({ content: err.message || '操作失败' });
    }
  },
});
