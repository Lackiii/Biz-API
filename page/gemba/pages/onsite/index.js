import { ISSUE_PRESETS } from '/util/gemba/constants';
import { createIssueWithImages, getPlan } from '/util/gemba/api';
import { getCorpId } from '/util/auth';
import { DINGTALK_AGENT_ID } from '/util/config';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    sessionId: null,
    session: null,
    issuePresets: ISSUE_PRESETS,
    form: {
      description: '',
      issue_type: '',
      deadline: '',
    },
    owner: null,
    evidenceUrls: [],
    issueIndex: 0,
    submitting: false,
  },
  onLoad(query) {
    const sessionId = query.sessionId;
    this.setData({
      sessionId,
      'form.issue_type': ISSUE_PRESETS[0],
    });
    if (sessionId) {
      this.loadPlan(sessionId);
    }
  },
  loadPlan(planId) {
    getPlan(planId)
      .then((session) => {
        this.setData({ session });
      })
      .catch((err) => {
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '加载计划失败') });
      });
  },
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },
  onIssueTypeChange(e) {
    const idx = e.detail.value;
    this.setData({
      issueIndex: idx,
      'form.issue_type': ISSUE_PRESETS[idx],
    });
  },
  pickDeadline() {
    dd.datePicker({
      format: 'yyyy-MM-dd',
      currentDate: this.data.form.deadline || undefined,
      success: (res) => {
        this.setData({ 'form.deadline': res.date });
      },
    });
  },
  chooseOwner() {
    const corpId = getCorpId() || '';
    dd.complexChoose({
      title: '选择责任人',
      corpId: corpId || undefined,
      appId: String(DINGTALK_AGENT_ID || ''),
      multiple: false,
      maxUsers: 1,
      limitTips: '只能选择1人',
      responseUserOnly: true,
      deptId: '-1',
      startWithDepartmentId: '0',
      success: (res) => {
        const user = (res.users && res.users[0]) || null;
        if (!user) {
          dd.showToast({ content: '请选择一位责任人' });
          return;
        }
        this.setData({
          owner: {
            user_id: user.userId || user.emplId || user.userid || user.name,
            name: user.name,
          },
        });
      },
      fail: (err) => {
        if (err && (err.errorMessage === '用户取消操作' || err.error === 11)) return;
        dd.showToast({
          type: 'fail',
          content: getErrorMessage(err, '选择责任人失败'),
        });
      },
    });
  },
  chooseEvidence() {
    dd.chooseImage({
      sourceType: ['camera', 'album'],
      count: 9,
      success: (res) => {
        const paths = res.filePaths || res.apFilePaths || [];
        this.setData({ evidenceUrls: [...this.data.evidenceUrls, ...paths] });
      },
    });
  },
  removeEvidence(e) {
    const { index } = e.currentTarget.dataset;
    const evidenceUrls = this.data.evidenceUrls.slice();
    evidenceUrls.splice(index, 1);
    this.setData({ evidenceUrls });
  },
  submit() {
    const { sessionId, form, owner, evidenceUrls, submitting } = this.data;
    if (submitting) return;
    if (!sessionId) {
      dd.showToast({ content: '请先发起 Gemba' });
      return;
    }
    if (!form.description.trim()) {
      dd.showToast({ content: '请填写问题记录' });
      return;
    }
    if (!owner) {
      dd.showToast({ content: '请确认责任人' });
      return;
    }
    if (!form.deadline) {
      dd.showToast({ content: '请设置整改 timeline' });
      return;
    }
    this.setData({ submitting: true });
    dd.showLoading({ content: '提交中...' });
    createIssueWithImages(
      {
        plan_id: sessionId,
        source: 'GEMBA_PLAN',
        description: form.description.trim(),
        category: form.issue_type,
        issue_type: form.issue_type,
        owner_id: owner.user_id,
        deadline: form.deadline,
      },
      evidenceUrls
    )
      .then(() => {
        dd.hideLoading();
        this.setData({ submitting: false });
        dd.showToast({ content: '已通知 Owner' });
        setTimeout(() => {
          dd.navigateBack();
        }, 800);
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ submitting: false });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '提交失败') });
      });
  },
});
