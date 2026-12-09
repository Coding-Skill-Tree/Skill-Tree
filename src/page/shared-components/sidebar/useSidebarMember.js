import { useEffect, useState } from "react";
import { getMe } from "../../../services/memberAuth.js";
import { AVATARS } from "../../member/onboarding/data/characterOptions.js";
import { useProgress } from "../../skill-map/hooks/useProgress.js";
import { allNodes, getStats } from "../../skill-map/lib/progress.js";
import { getCachedMember, setCachedMember } from "./memberCache.js";

// sidebar 使用者區塊的資料：{ nickname, avatar, stats, isMemberLoading }。
// 未登入或讀取失敗時顯示預設暱稱與頭像，不顯示錯誤、不導頁。
// 等級與經驗值是本機示範進度，和個人檔案頁同一算法。
// 訪客頁（/demo）不可使用：這裡會讀取會員帳號。
export function useSidebarMember() {
  const [user, setUser] = useState(getCachedMember);
  const { progress } = useProgress();

  useEffect(() => {
    let alive = true;
    getMe()
      .catch(() => null)
      .then((me) => {
        // 資料回來前就換頁也要記住，下一頁才不會又是空白
        setCachedMember(me);
        if (alive) setUser(me);
      });
    return () => {
      alive = false;
    };
  }, []);

  return {
    nickname: user?.username || "前端學習者",
    avatar: AVATARS.find((a) => a.id === user?.avatarId) ?? null,
    stats: getStats(allNodes, progress),
    isMemberLoading: user === undefined,
  };
}
