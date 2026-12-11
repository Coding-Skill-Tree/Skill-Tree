import { AVATARS } from "../../member/onboarding/data/characterOptions.js";
import { useMember } from "../memberContext.js";
import { useMemberXp } from "./useMemberXp.js";

// 會員頁面共用的資料：會員本身、側欄暱稱／頭像，以及 XP 統計。
// 會員資料來自 RequireMember（useMember），頁面必須包在它裡面；不必再自己打 /me。
// 等級與經驗值來自 useMemberXp（後端 /api/me/xp）。
// 訪客頁（/demo）不可使用：它沒有包在 RequireMember 裡。
export function useSidebarMember() {
  const { user } = useMember();
  const stats = useMemberXp();

  return {
    user,
    nickname: user?.username || "前端學習者",
    avatar: AVATARS.find((a) => a.id === user?.avatarId) ?? null,
    stats,
    isMemberLoading: !user,
  };
}
