import { SESSION_STATUS_LABEL } from '/util/gemba/constants';
import { listPlans, completePlan, getStats, getExportUrl } from '/util/gemba/api';
import { getToken } from '/util/auth';
import { getErrorMessage } from '/util/request';

Page({
  data: {
    filters: {
      start_date: '',
      end_date: '',
      department_name: '',
      department_id: '',
    },
    exportData: [],
    stats: null,
    processView: 'phase',
  },
  onShow() {
    this.doExport();
  },
  onInput(e) {
    const { field } = e.currentTarget.dataset;
    this.setData({ [`filters.${field}`]: e.detail.value });
  },
  pickFilterDate(e) {
    const field = e.currentTarget.dataset.field;
    dd.datePicker({
      format: 'yyyy-MM-dd',
      success: (res) => {
        this.setData({ [`filters.${field}`]: res.date });
      },
    });
  },
  doExport() {
    const { filters } = this.data;
    dd.showLoading({ content: '加载中...' });
    const params = { page: 1, page_size: 100 };
    if (filters.department_id) params.department_id = filters.department_id;

    Promise.all([
      listPlans(params),
      getStats({
        department_id: filters.department_id || undefined,
        start_date: filters.start_date || undefined,
        end_date: filters.end_date || undefined,
      }).catch(() => null),
    ])
      .then(([planRes, stats]) => {
        dd.hideLoading();
        let data = planRes.items || [];
        if (filters.department_name) {
          data = data.filter((s) => (s.department_name || '').indexOf(filters.department_name) >= 0);
        }
        if (filters.start_date) {
          data = data.filter((s) => (s.initiate_date || '') >= filters.start_date);
        }
        if (filters.end_date) {
          data = data.filter((s) => (s.initiate_date || '') <= filters.end_date);
        }
        const labeled = data.map((s) => ({
          ...s,
          statusLabel: SESSION_STATUS_LABEL[s.status] || s.status,
          issueCount: s.issue_count || 0,
          tracking: s.tracking || [],
          issues: s.issues || [],
        }));
        this.setData({ exportData: labeled, stats });
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ exportData: [] });
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '查询失败') });
      });
  },
  downloadExcel() {
    const url = getExportUrl({});
    dd.downloadFile({
      url,
      header: {
        Authorization: getToken() ? `Bearer ${getToken()}` : '',
      },
      success: (res) => {
        if (res.filePath || res.apFilePath) {
          dd.openDocument({
            filePath: res.filePath || res.apFilePath,
            fileType: 'xlsx',
            fail: () => dd.showToast({ content: '文件已下载，请用本地应用打开' }),
          });
        } else {
          dd.showToast({ content: '导出完成' });
        }
      },
      fail: (err) => {
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '导出失败') });
      },
    });
  },
  switchProcessView(e) {
    this.setData({ processView: e.currentTarget.dataset.view });
  },
  closeSession(e) {
    const { id } = e.currentTarget.dataset;
    dd.showLoading({ content: '处理中...' });
    completePlan(id)
      .then(() => {
        dd.hideLoading();
        dd.showToast({ content: 'Gemba 已结束' });
        this.doExport();
      })
      .catch((err) => {
        dd.hideLoading();
        dd.showToast({ type: 'fail', content: getErrorMessage(err, '结束失败') });
      });
  },
});
