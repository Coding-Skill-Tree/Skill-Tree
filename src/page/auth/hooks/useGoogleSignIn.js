import { useNavigate } from "react-router";
import { googleAuth } from "../../../services/memberAuth.js";
import { ROUTES } from "../../member/forget_pwd/data/authContent.js";
import { getGoogleErrorMessage } from "./googleSignInErrors.js";

// 登入頁與註冊頁共用的 Google 登入處理。
//   onNotice({ id, text })：要顯示浮動通知時呼叫（傳 null 代表清掉）
//   setSubmitting(boolean)：處理期間讓頁面鎖住表單
// 回傳 handleCredential(credential)，交給 <GoogleButton onCredential>。
// 成功後依是否已建立角色導向學習地圖或建立角色頁（取代目前頁面，不留下上一頁）。
export function useGoogleSignIn({ onNotice, setSubmitting }) {
  const navigate = useNavigate();

  return async function handleCredential(credential) {
    setSubmitting(true);
    onNotice(null);
    try {
      const member = await googleAuth(credential);
      navigate(member.onboardingCompleted ? ROUTES.learn : ROUTES.onboarding, { replace: true });
    } catch (error) {
      onNotice({ id: Date.now(), text: getGoogleErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };
}
