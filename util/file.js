/**
 * 文件上传 — POST /api/v1/file/images
 */
import { API_BASE_URL } from '/util/config';
import { getToken } from '/util/auth';
import { getErrorMessage } from '/util/request';

function parseUploadBody(raw) {
  const body = typeof raw === 'string' ? JSON.parse(raw) : raw;
  if (body && typeof body === 'object' && Object.prototype.hasOwnProperty.call(body, 'code')) {
    if (body.code === 0 || body.code === '0') return body.data;
    throw new Error(body.message || '上传失败');
  }
  return body;
}

/** 上传单张图片，返回可访问 URL */
export function uploadImage(filePath) {
  return new Promise((resolve, reject) => {
    dd.uploadFile({
      url: `${API_BASE_URL}/file/images`,
      fileType: 'image',
      fileName: 'file',
      filePath,
      header: {
        Authorization: getToken() ? `Bearer ${getToken()}` : '',
      },
      success: (res) => {
        try {
          if (res.statusCode && res.statusCode >= 400) {
            reject(new Error(`上传失败 HTTP ${res.statusCode}`));
            return;
          }
          const data = parseUploadBody(res.data);
          const url = (data && (data.url || data.file_url)) || '';
          if (!url) {
            reject(new Error('上传成功但未返回 URL'));
            return;
          }
          resolve(url);
        } catch (e) {
          reject(e);
        }
      },
      fail: (err) => reject(new Error(getErrorMessage(err, '图片上传失败'))),
    });
  });
}

/** 批量上传本地路径；已是 http(s) 的直接保留 */
export function uploadImages(paths = []) {
  const tasks = (paths || []).map((p) => {
    if (!p) return Promise.resolve('');
    if (/^https?:\/\//i.test(p)) return Promise.resolve(p);
    return uploadImage(p);
  });
  return Promise.all(tasks).then((urls) => urls.filter(Boolean));
}
