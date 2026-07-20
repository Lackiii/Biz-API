import { getUser } from '/util/auth';
import { MOCK_USER } from '/util/config';

/**
 * 优先使用钉钉登录缓存的用户信息
 */
export function getCurrentUser() {
  const user = getUser();
  if (user) return user;
  return { ...MOCK_USER };
}
