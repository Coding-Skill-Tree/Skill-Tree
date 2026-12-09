import { AVATARS } from "../../member/onboarding/data/characterOptions.js";
import { useMember } from "../memberContext.js";
import { useMemberXp } from "./useMemberXp.js";

// sidebar 使用者區塊的資料：{ nickname, avatar, stats, isMemberLoading }。
// 會員資料來自 RequireMember（useMember），頁面必須包在它裡面；不必再自己打 /me。
// 等級與經驗值來自 useMemberXp（後端 /api/me/xp）。
// 訪客頁（/demo）不可使用：它沒有包在 RequireMember 裡。
export function useSidebarMember() {
  const { user } = useMember();
  const stats = useMemberXp();

  return {
    nickname: user?.username || "前端學習者",
    avatar: AVATARS.find((a) => a.id === user?.avatarId) ?? null,
    stats,
    isMemberLoading: !user,
  };
}
