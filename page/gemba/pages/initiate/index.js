import { THEME_PRESETS } from '/util/gemba/constants';
import { createAndLaunchPlan } from '/util/gemba/api';
import { getCurrentUser } from '/util/user';
import { getCorpId } from '/util/auth';
import { DINGTALK_AGENT_ID } from '/util/config';
import { getErrorMessage } from '/util/request';

function normalizeDeptList(list) {
  return (list || [])
    .map((d) => ({
      dept_id: String(d.dept_id != null ? d.dept_id : d.id != null ? d.id : d.departmentId || ''),
      dept_name: d.dept_name || d.name || d.departmentName || '',
    }))
    .filter((d) => d.dept_id || d.dept_name);
}

function deptsFromUser(user) {
  if (!user) return [];
  if (Array.isArray(user.departments) && user.departments.length) {
    return normalizeDeptList(user.departments);
  }
  if (Array.isArray(user.department_ids) && user.department_ids.length) {
    const names = user.department_names || [];
    return user.department_ids.map((id, i) => ({
      dept_id: String(id),
      dept_name: names[i] || (i === 0 ? user.dept_name : String(id)) || String(id),
    }));
  }
  if (user.dept_id || user.dept_name) {
    return [
      {
        dept_id: String(user.dept_id || ''),
        dept_name: user.dept_name || '未指定部门',
      },
    ];
  }
  return [];
}

/** complexChoose 公共参数（企业内部应用 appId 传 agentId） */
function buildComplexChooseBase(title) {
  const corpId = getCorpId() || '';
  return {
    title,
    corpId: corpId || undefined,
    appId: String(DINGTALK_AGENT_ID || ''),
    // iOS: deptId=-1 从企业根目录；Android: startWithDepartmentId=0 从企业根目录
    deptId: '-1',
    startWithDepartmentId: '0',
  };
}

Page({
  data: {
    themePresets: THEME_PRESETS,
    form: {
      initiator_id: '',
      initiator_name: '',
      department_id: '',
      department_name: '',
      initiate_date: '',
      area: '',
      custom_theme: '',
    },
    themeIndex: 0,
    selectedPreset: '',
    selectedThemes: [],
    participants: [],
    /** false=本人发起；true=代他人发起 */
    isProxyMode: false,
    deptOptions: [],
    deptNames: [],
    deptIndex: 0,
    submitting: false,
  },
  onLoad() {
    const today = this.formatDate(new Date());
    this.setData({ 'form.initiate_date': today });
    this.resetToSelf();
  },
  formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  },
  applyDepartmentSelection(depts, preferredId) {
    const options = (depts || []).filter((d) => d && (d.dept_id || d.dept_name));
    let deptIndex = 0;
    if (preferredId) {
      const found = options.findIndex((d) => String(d.dept_id) === String(preferredId));
      if (found >= 0) deptIndex = found;
    }
    const selected = options[deptIndex] || { dept_id: '', dept_name: '' };
    this.setData({
      deptOptions: options,
      deptNames: options.map((d) => d.dept_name || d.dept_id || '未命名部门'),
      deptIndex,
      'form.department_id': selected.dept_id || '',
      'form.department_name': selected.dept_name || '',
    });
  },
  setSingleDepartment(dept) {
    if (!dept || (!dept.dept_id && !dept.dept_name)) return;
    this.applyDepartmentSelection([dept], dept.dept_id);
  },
  clearDepartment() {
    this.setData({
      deptOptions: [],
      deptNames: [],
      deptIndex: 0,
      'form.department_id': '',
      'form.department_name': '',
    });
  },
  resetToSelf() {
    const user = getCurrentUser();
    const localDepts = deptsFromUser(user);
    this.setData({
      isProxyMode: false,
      'form.initiator_id': user.user_id || '',
      'form.initiator_name': user.name || '',
    });
    this.applyDepartmentSelection(localDepts, user.dept_id);
  },
  /**
   * 选择发起部门：使用 dd.chooseDepartments（专用选部门组件）
   */
  chooseDepartment() {
    const corpId = getCorpId() || '';
    const picked = this.data.form.department_id
      ? [String(this.data.form.department_id)]
      : [];
    dd.chooseDepartments({
      title: '选择发起部门',
      corpId: corpId || undefined,
      appId: String(DINGTALK_AGENT_ID || ''),
      multiple: false,
      maxDepartments: 1,
      limitTips: '只能选择1个部门',
      pickedDepartments: picked,
      success: (res) => {
        const depts = normalizeDeptList((res && res.departments) || []);
        if (!depts.length) {
          dd.showToast({ content: '请选择一个部门' });
          return;
        }
        this.setSingleDepartment(depts[0]);
      },
      fail: (err) => {
        if (err && (err.errorMessage === '用户取消操作' || err.error === 11)) return;
        dd.showToast({
          type: 'fail',
          content: getErrorMessage(err, '选择部门失败'),
        });
      },
    });
  },
  /** 选择发起人：仅选人 */
  chooseInitiator() {
    dd.complexChoose({
      ...buildComplexChooseBase('选择发起人'),
      multiple: false,
      maxUsers: 1,
      limitTips: '只能选择1人',
      responseUserOnly: true,
      success: (res) => {
        const picked = (res.users && res.users[0]) || null;
        if (!picked) {
          dd.showToast({ content: '请选择一位发起人' });
          return;
        }
        const userId = picked.userId || picked.emplId || picked.userid || '';
        const name = picked.name || '';
        if (!userId && !name) {
          dd.showToast({ content: '未获取到人员信息' });
          return;
        }

        const me = getCurrentUser();
        const isSelf =
          !userId ||
          String(userId) === String(me.user_id) ||
          String(userId) === String(me.dingtalk_userid);

        if (isSelf) {
          this.resetToSelf();
          return;
        }

        this.setData({
          isProxyMode: true,
          'form.initiator_id': userId,
          'form.initiator_name': name,
        });
        this.clearDepartment();
        // 代他人发起后，直接打开选部门（可勾选部门）
        this.chooseDepartment();
      },
      fail: (err) => {
        if (err && (err.errorMessage === '用户取消操作' || err.error === 11)) return;
        dd.showToast({
          type: 'fail',
          content: getErrorMessage(err, '选择发起人失败'),
        });
      },
    });
  },
  onDeptChange(e) {
    const idx = Number(e.detail.value);
    const dept = this.data.deptOptions[idx];
    if (!dept) return;
    this.setData({
      deptIndex: idx,
      'form.department_id': dept.dept_id || '',
      'form.department_name': dept.dept_name || '',
    });
  },
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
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
    dd.complexChoose({
      ...buildComplexChooseBase('选择参与人员'),
      multiple: true,
      maxUsers: 20,
      limitTips: '选择人数不能超过20个',
      responseUserOnly: true,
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
    if (!form.initiator_name) {
      dd.showToast({ content: '请选择发起人' });
      return;
    }
    if (!form.department_name) {
      dd.showToast({ content: '请选择发起部门' });
      return;
    }
    if (!form.initiate_date) {
      dd.showToast({ content: '请选择发起日期' });
      return;
    }
    if (!form.area.trim()) {
      dd.showToast({ content: '请填写 Gemba 区域' });
      return;
    }
    const participant_ids = participants.map((p) => p.user_id).filter(Boolean);
    this.setData({ submitting: true });
    dd.showLoading({ content: '提交中...' });
    createAndLaunchPlan({
      title: `${form.initiate_date} ${form.area.trim()}`,
      initiator_id: form.initiator_id || '',
      initiator_name: form.initiator_name,
      department_id: form.department_id || 'DEPT-UNKNOWN',
      department_name: form.department_name,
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
