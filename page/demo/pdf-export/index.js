import { MOCK_PRESETS, getMockReport } from '/util/demo/report-mock';
import { jsonToPdf, openPdfBase64 } from '/util/demo/pdf-api';

Page({
  data: {
    presets: MOCK_PRESETS,
    presetIndex: 0,
    jsonText: '',
    jsonError: '',
    exporting: false,
  },
  onLoad() {
    this.loadPreset(0);
  },
  loadPreset(index) {
    const preset = MOCK_PRESETS[index];
    if (!preset) return;
    this.setData({
      presetIndex: index,
      jsonText: JSON.stringify(preset.data, null, 2),
      jsonError: '',
    });
  },
  onPresetChange(e) {
    this.loadPreset(Number(e.detail.value));
  },
  onJsonInput(e) {
    this.setData({ jsonText: e.detail.value, jsonError: '' });
  },
  resetMock() {
    const { presetIndex } = this.data;
    const id = MOCK_PRESETS[presetIndex].id;
    this.setData({
      jsonText: JSON.stringify(getMockReport(id), null, 2),
      jsonError: '',
    });
  },
  parseJson() {
    try {
      return JSON.parse(this.data.jsonText);
    } catch (e) {
      this.setData({ jsonError: 'JSON 格式错误，请检查' });
      throw e;
    }
  },
  exportPdf() {
    if (this.data.exporting) return;
    let payload;
    try {
      payload = this.parseJson();
    } catch (e) {
      return;
    }

    this.setData({ exporting: true });
    dd.showLoading({ content: '生成 PDF...' });

    jsonToPdf(payload)
      .then((res) => openPdfBase64(res.pdf_base64, res.filename))
      .then(() => {
        dd.hideLoading();
        this.setData({ exporting: false });
        dd.showToast({ type: 'success', content: 'PDF 已生成' });
      })
      .catch((err) => {
        dd.hideLoading();
        this.setData({ exporting: false });
        dd.showToast({
          type: 'fail',
          content: (err && err.errorMessage) || (err && err.message) || '生成失败，请确认后端已启动',
        });
      });
  },
});
