import { useEffect, useState } from "react";
import { getMe } from "../../../services/memberAuth.js";
import { AVATARS } from "../../member/onboarding/data/characterOptions.js";
import { useProgress } from "../../skill-map/hooks/useProgress.js";
import { allNodes, getStats } from "../../skill-map/lib/progress.js";

// sidebar 使用者區塊的資料：{ nickname, avatar, stats }。
// 未登入或讀取失敗時保留預設暱稱與頭像，不顯示錯誤、不導頁。
// 等級與經驗值是本機示範進度，和個人檔案頁同一算法。
// 訪客頁（/demo）不可使用：這裡會讀取會員帳號。
export function useSidebarMember() {
  const [user, setUser] = useState(null);
  const { progress } = useProgress();

  useEffect(() => {
    let alive = true;
    getMe()
      .then((me) => {
        if (alive) setUser(me);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return {
    nickname: user?.username || "前端學習者",
    avatar: AVATARS.find((a) => a.id === user?.avatarId) ?? null,
    stats: getStats(allNodes, progress),
  };
}
