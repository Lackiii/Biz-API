import { API_BASE_URL } from '/util/config';
import { getToken } from '/util/auth';

/**
 * 将 JSON 提交后端生成 PDF，返回 base64
 */
export function jsonToPdf(reportData) {
  return new Promise((resolve, reject) => {
    dd.httpRequest({
      url: `${API_BASE_URL}/demo/report/pdf`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: getToken() ? `Bearer ${getToken()}` : '',
      },
      data: JSON.stringify(reportData),
      dataType: 'json',
      success: (res) => {
        if (res.status >= 200 && res.status < 300) {
          const body = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          if (body && body.pdf_base64) {
            resolve(body);
          } else {
            reject(new Error('响应缺少 pdf_base64'));
          }
        } else {
          reject(res);
        }
      },
      fail: reject,
    });
  });
}

/**
 * base64 PDF 写入本地并打开预览
 */
export function openPdfBase64(pdfBase64, filename) {
  return new Promise((resolve, reject) => {
    const name = (filename || 'report.pdf').replace(/[/\\]/g, '_');
    const filePath = `${dd.env.USER_DATA_PATH}/${name}`;
    const fs = dd.getFileSystemManager();
    fs.writeFile({
      filePath,
      data: pdfBase64,
      encoding: 'base64',
      success: () => {
        dd.openDocument({
          filePath,
          fileType: 'pdf',
          success: resolve,
          fail: reject,
        });
      },
      fail: reject,
    });
  });
}
