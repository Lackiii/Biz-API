/**
 * 全局配置 — 联调时修改 API_BASE_URL
 */

/** 企业内部应用 AgentId（工作台应用） */
export const DINGTALK_AGENT_ID = '4756892169';

/** 钉钉小程序 MiniAppId */
export const DINGTALK_MINI_APP_ID = '5000000006795048';

/**
 * 后端 API 根地址（勿用 localhost，钉钉小程序无法访问）
 * 请改为本机局域网 IP，并在钉钉开发者后台 > 小程序 > 安全设置 加入 HTTP 可信域名
 */
export const API_BASE_URL = 'http://221.5.60.140:8008/api/v1';

/** 本地存储 key */
export const AUTH_STORAGE_KEY = 'ioffice_auth';

/** 已关闭 mock 降级，登录失败会直接报错 */
export const AUTH_MOCK_FALLBACK = false;

/** 仅 AUTH_MOCK_FALLBACK=true 时使用 */
export const MOCK_USER = {
  user_id: 'user_demo',
  name: '张三',
  dept_id: 'dept_qc',
  dept_name: 'QC 检测中心',
  email: 'zhangsan@example.com',
};
