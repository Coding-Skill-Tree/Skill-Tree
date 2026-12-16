import { useEffect, useState } from "react";
import { getMemberXp } from "../../dashboard/service/memberXpService.js";
import { useMember } from "../memberContext.js";
import { getCachedMember, getCachedXp, setCachedXp } from "./memberCache.js";
import { toSidebarStats } from "./memberStats.js";

// sidebar 的等級與累積經驗值，來自後端 GET /api/me/xp，回傳 { level, xp }。
// 載入中、未登入或讀取失敗時是 { level: "—", xp: "—" }，不顯示錯誤、不導頁。
// RequireMember 通知會員資料需要更新時重新讀取。
// 訪客頁（/demo）不可使用：這裡會讀取會員資料。
export function useMemberXp() {
  const { user, memberDataRevision } = useMember();
  const memberId = user.userId;
  const [balance, setBalance] = useState(() => ({
    memberId,
    xp: getCachedMember()?.userId === memberId ? getCachedXp() : undefined,
  }));

  useEffect(() => {
    let alive = true;
    getMemberXp()
      .catch(() => null)
      .then((xp) => {
        if (!alive || getCachedMember()?.userId !== memberId) return;
        setCachedXp(xp);
        setBalance({ memberId, xp });
      });
    return () => {
      alive = false;
    };
  }, [memberId, memberDataRevision]);

  return toSidebarStats(balance.memberId === memberId ? balance.xp : undefined);
}
