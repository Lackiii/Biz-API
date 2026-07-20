import { listPlans, listIssues, addTrackingWithImages } from '/util/gemba/api';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    sessions: [],
    sessionIndex: 0,
    selectedSessionId: null,
    selectedSessionLabel: '',
    tasks: [],
    taskIndex: 0,
    selectedIssueId: null,
    selectedIssueLabel: '',
    form: {
      title: '',
      escalation_note: '',
      follow_up_note: '',
    },
    rectificationUrls: [],
    escalatedTo: null,
    submitting: false,
  },
  onShow() {
    this.loadSessions();
  },
  loadSessions() {
    listPlans({ page: 1, page_size: 50, status: 'IN_PROGRESS' })
      .then((res) => {
        const sessions = (res.items || []).map((s) => ({
          ...s,
          label: `${s.area || '未命名'} · ${s.initiate_date}（${s.issue_count || 0} 个问题）`,
        }));
        if (!sessions.length) {
          this.setData({
            sessions: [],
            selectedSessionId: null,
            selectedSessionLabel: '',
            tasks: [],
            selectedIssueId: null,
            selectedIssueLabel: '',
          });
          return;
        }
        let sessionIndex = sessions.findIndex((s) => s.id === this.data.selectedSessionId);
        if (sessionIndex < 0) sessionIndex = 0;
        const session = sessions[sessionIndex];
        this.setData({
          sessions,
          sessionIndex,
          selectedSessionId: session.id,
          selectedSessionLabel: session.label,
        });
        this.loadIssues(session.id);
      })
      .catch((err) => {
        this.setData({ sessions: [] });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '加载失败') });
      });
  },
  loadIssues(planId) {
    listIssues({ plan_id: planId, page: 1, page_size: 100 })
      .then((res) => {
        const tasks = (res.items || []).map((i) => ({
          ...i,
          label: `${i.issue_type || '问题'}：${i.description || i.title}`,
        }));
        if (!tasks.length) {
          this.setData({
            tasks: [],
            taskIndex: 0,
            selectedIssueId: null,
            selectedIssueLabel: '',
          });
          return;
        }
        let taskIndex = tasks.findIndex((t) => t.id === this.data.selectedIssueId);
        if (taskIndex < 0) taskIndex = 0;
        const task = tasks[taskIndex];
        this.setData({
          tasks,
          taskIndex,
          selectedIssueId: task.id,
          selectedIssueLabel: task.label,
        });
      })
      .catch((err) => {
        this.setData({ tasks: [] });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '加载问题失败') });
      });
  },
  onSessionChange(e) {
    const idx = Number(e.detail.value);
    const session = this.data.sessions[idx];
    if (!session) return;
    this.setData({
      sessionIndex: idx,
      selectedSessionId: session.id,
      selectedSessionLabel: session.label,
      selectedIssueId: null,
      selectedIssueLabel: '',
    });
    this.loadIssues(session.id);
  },
  selectIssue(e) {
    const idx = Number(e.detail.value);
    const task = this.data.tasks[idx];
    if (!task) return;
    this.setData({
      taskIndex: idx,
      selectedIssueId: task.id,
      selectedIssueLabel: task.label,
    });
  },
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`form.${field}`]: e.detail.value });
  },
  chooseRectificationEvidence() {
    dd.chooseImage({
      sourceType: ['camera', 'album'],
      count: 9,
      success: (res) => {
        const paths = res.filePaths || res.apFilePaths || [];
        this.setData({ rectificationUrls: [...this.data.rectificationUrls, ...paths] });
      },
    });
  },
  chooseEscalateTarget() {
    dd.chooseContact({
      chooseType: 'single',
      success: (res) => {
        const user = (res.users && res.users[0]) || res;
        this.setData({
          escalatedTo: {
            user_id: user.userId || user.emplId || user.name,
            name: user.name,
          },
        });
      },
    });
  },
  submitTracking() {
    const { selectedIssueId, form, rectificationUrls, escalatedTo, submitting } = this.data;
    if (submitting) return;
    if (!this.data.selectedSessionId) {
      dd.showToast({ content: '请先选择关联的 Gemba' });
      return;
    }
    if (!selectedIssueId) {
      dd.showToast({ content: '请选择待跟踪问题' });
      return;
    }
    if (!form.title.trim()) {
      dd.showToast({ content: '请填写整改标题' });
      return;
    }
    const wantEscalate = !!(form.escalation_note && form.escalation_note.trim());
    if (wantEscalate && !escalatedTo) {
      dd.showToast({ content: '请选择升级对象' });
      return;
    }
    this.setData({ submitting: true });
    dd.showLoading({ content: '提交中...' });
    addTrackingWithImages(
      selectedIssueId,
      {
        title: form.title.trim(),
        description: form.title.trim(),
        is_escalated: wantEscalate,
        escalate_to: escalatedTo ? escalatedTo.user_id : null,
        escalate_reason: form.escalation_note.trim(),
        escalation_note: form.escalation_note.trim(),
        follow_up_note: form.follow_up_note.trim(),
        support_request: form.follow_up_note.trim() || null,
      },
      rectificationUrls
    )
      .then(() => {
        dd.hideLoading();
        this.setData({
          submitting: false,
          form: { title: '', escalation_note: '', follow_up_note: '' },
          rectificationUrls: [],
          escalatedTo: null,
        });
        dd.showToast({ content: wantEscalate ? '已 Escalate 通知上级' : '整改记录已保存' });
        this.loadSessions();
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ submitting: false });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '提交失败') });
      });
  },
  goFollowUp() {
    dd.showToast({ content: '发起人跟进：可在 Gemba 清单查看进度' });
    dd.navigateTo({ url: '/page/gemba/pages/list/index' });
  },
});
