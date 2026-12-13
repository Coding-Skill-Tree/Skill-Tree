import { ApiRequestError } from "../../services/api.js";
import { ROUTES } from "../member/profile/data/profileContent.js";

// 判斷「這個人現在能不能看需要登入的頁面」。回傳三種結果之一：
//   { user }      已登入且完成建立角色 → 顯示頁面
//   { redirect }  要導去別的頁面（登入頁或建立角色頁）
//   { error }     暫時查不到（網路錯誤、5xx）→ 顯示「載入失敗」與重試，不導頁

// getMe() 成功時：還沒建立角色就導去建立角色頁
export function resolveSession(user) {
  if (!user) return { error: true };
  if (!user.onboardingCompleted) return { redirect: ROUTES.onboarding };
  return { user };
}

// getMe() 失敗時：只有 401（沒登入）才導去登入頁，其餘都當成暫時失敗
export function resolveSessionError(error) {
  if (error instanceof ApiRequestError && error.status === 401) {
    return { redirect: ROUTES.login };
  }
  return { error: true };
}
