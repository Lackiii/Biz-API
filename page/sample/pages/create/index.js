import {
  TRANSPORT_CONDITIONS,
  RECEIVE_DEPTS,
} from '/util/sample/constants';
import { mockCreateOrder, getCurrentUser } from '/util/sample/mock';

Page({
  data: {
    transportOptions: TRANSPORT_CONDITIONS,
    receiveDepts: RECEIVE_DEPTS,
    deptIndex: 0,
    selectedTransport: [],
    form: {
      supplier: '',
      transport_date: '',
      contact_name: '',
      contact_dept: '',
      contact_email: '',
      transport_condition_other: '',
      batch_no: '',
      sample_name: '',
      concentration: '',
      specification: '',
      storage_condition: '',
      quantity: '',
      remark: '',
    },
    samplePhotos: [],
  },
  onLoad() {
    const user = getCurrentUser();
    const today = this.formatDate(new Date());
    this.setData({
      'form.contact_name': user.name,
      'form.contact_dept': user.dept_name,
      'form.contact_email': user.email || '',
      'form.transport_date': today,
    });
  },
  formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },
  pickTransportDate() {
    dd.datePicker({
      format: 'yyyy-MM-dd',
      currentDate: this.data.form.transport_date,
      success: (res) => {
        this.setData({ 'form.transport_date': res.date });
      },
    });
  },
  toggleTransport(e) {
    const { item } = e.currentTarget.dataset;
    let selected = this.data.selectedTransport.slice();
    const idx = selected.indexOf(item);
    if (idx >= 0) {
      selected.splice(idx, 1);
    } else {
      selected.push(item);
    }
    this.setData({ selectedTransport: selected });
  },
  onDeptChange(e) {
    this.setData({ deptIndex: Number(e.detail.value) });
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
    const { form, deptIndex, selectedTransport, samplePhotos } = this.data;
    if (!form.supplier.trim()) {
      dd.showToast({ content: '请填写供应方' });
      return;
    }
    if (!form.transport_date) {
      dd.showToast({ content: '请选择运输日期' });
      return;
    }
    if (!form.sample_name.trim()) {
      dd.showToast({ content: '请填写样品名称' });
      return;
    }
    if (!form.batch_no.trim()) {
      dd.showToast({ content: '请填写样品批号' });
      return;
    }
    if (!selectedTransport.length) {
      dd.showToast({ content: '请选择运输条件' });
      return;
    }
    if (selectedTransport.indexOf('其他') >= 0 && !form.transport_condition_other.trim()) {
      dd.showToast({ content: '请补充其他运输条件说明' });
      return;
    }
    const dept = RECEIVE_DEPTS[deptIndex];
    const order = mockCreateOrder({
      ...form,
      supplier: form.supplier.trim(),
      batch_no: form.batch_no.trim(),
      sample_name: form.sample_name.trim(),
      transport_conditions: selectedTransport,
      transport_condition_other: form.transport_condition_other.trim(),
      receive_dept_id: dept.dept_id,
      receive_dept_name: dept.dept_name,
      sample_photos: samplePhotos,
    });
    dd.showToast({ content: '送样单已创建' });
    setTimeout(() => {
      dd.redirectTo({ url: `/page/sample/pages/detail/index?id=${order.id}` });
    }, 800);
  },
});
