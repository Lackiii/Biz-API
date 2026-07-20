import { THEME_PRESETS } from '/util/gemba/constants';
import { createAndLaunchPlan } from '/util/gemba/api';
import { getCurrentUser } from '/util/user';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    themePresets: THEME_PRESETS,
    form: {
      initiator_name: '',
      department_name: '',
      initiate_date: '',
      area: '',
      custom_theme: '',
    },
    themeIndex: 0,
    selectedPreset: '',
    selectedThemes: [],
    participants: [],
    useCustomInitiator: false,
    useCustomDept: false,
    submitting: false,
  },
  onLoad() {
    const user = getCurrentUser();
    const today = this.formatDate(new Date());
    this.setData({
      'form.initiator_name': user.name,
      'form.department_name': user.dept_name || '',
      'form.initiate_date': today,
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
  toggleCustomInitiator() {
    const useCustomInitiator = !this.data.useCustomInitiator;
    const user = getCurrentUser();
    this.setData({
      useCustomInitiator,
      'form.initiator_name': useCustomInitiator ? '' : user.name,
    });
  },
  toggleCustomDept() {
    const useCustomDept = !this.data.useCustomDept;
    const user = getCurrentUser();
    this.setData({
      useCustomDept,
      'form.department_name': useCustomDept ? '' : (user.dept_name || ''),
    });
  },
  pickDate() {
    dd.datePicker({
      format: 'yyyy-MM-dd',
      currentDate: this.data.form.initiate_date,
      success: (res) => {
        this.setData({ 'form.initiate_date': res.date });
      },
    });
  },
  onThemeChange(e) {
    const idx = Number(e.detail.value);
    this.setData({
      themeIndex: idx,
      selectedPreset: THEME_PRESETS[idx] || '',
    });
  },
  addTheme() {
    const custom = (this.data.form.custom_theme || '').trim();
    const preset = this.data.selectedPreset || THEME_PRESETS[this.data.themeIndex] || '';
    const theme = custom || preset;
    if (!theme) {
      dd.showToast({ content: '请选择或输入主题' });
      return;
    }
    if (this.data.selectedThemes.indexOf(theme) >= 0) {
      dd.showToast({ content: '主题已存在' });
      return;
    }
    this.setData({
      selectedThemes: [...this.data.selectedThemes, theme],
      'form.custom_theme': '',
    });
  },
  removeTheme(e) {
    const { index } = e.currentTarget.dataset;
    const selectedThemes = this.data.selectedThemes.slice();
    selectedThemes.splice(index, 1);
    this.setData({ selectedThemes });
  },
  chooseParticipants() {
    dd.chooseContact({
      chooseType: 'multi',
      includeMe: true,
      multiChooseMax: 20,
      success: (res) => {
        const users = (res.users || []).map((u) => ({
          user_id: u.userId || u.emplId || u.name,
          name: u.name,
        }));
        this.setData({ participants: users });
      },
    });
  },
  submit() {
    const { form, selectedThemes, participants, submitting } = this.data;
    if (submitting) return;
    if (!form.initiate_date) {
      dd.showToast({ content: '请选择发起日期' });
      return;
    }
    if (!form.area.trim()) {
      dd.showToast({ content: '请填写 Gemba 区域' });
      return;
    }
    const user = getCurrentUser();
    const participant_ids = participants.map((p) => p.user_id).filter(Boolean);
    this.setData({ submitting: true });
    dd.showLoading({ content: '提交中...' });
    createAndLaunchPlan({
      title: `${form.initiate_date} ${form.area.trim()}`,
      department_id: user.dept_id || 'DEPT-UNKNOWN',
      department_name: form.department_name || user.dept_name || '未指定部门',
      area: form.area.trim(),
      scheduled_date: form.initiate_date,
      topics: selectedThemes,
      participant_ids,
    })
      .then((plan) => {
        dd.hideLoading();
        this.setData({ submitting: false });
        dd.showToast({ content: '发起成功，已通知参与人员' });
        setTimeout(() => {
          dd.redirectTo({ url: `/page/gemba/pages/onsite/index?sessionId=${plan.id}` });
        }, 800);
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ submitting: false });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '发起失败') });
      });
  },
});
