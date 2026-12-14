import { useEffect, useState } from "react";
import { getMemberXp } from "../../dashboard/service/memberXpService.js";
import { useMember } from "../memberContext.js";
import { getCachedMember, getCachedXp, setCachedXp } from "./memberCache.js";
import { toSidebarStats } from "./memberStats.js";
import { subscribeToMemberStateUpdated } from "../../../services/memberStateEvents.js";

// sidebar 的等級與累積經驗值，來自後端 GET /api/me/xp，回傳 { level, xp }。
// 載入中、未登入或讀取失敗時是 { level: "—", xp: "—" }，不顯示錯誤、不導頁。
// 儀錶板完成學習後會發出 "xp-updated"，收到就重新讀取。
// 訪客頁（/demo）不可使用：這裡會讀取會員資料。
export function useMemberXp() {
  const { user } = useMember();
  const memberId = user.userId;
  const [balance, setBalance] = useState(() => ({
    memberId,
    xp: getCachedMember()?.userId === memberId ? getCachedXp() : undefined,
  }));

  useEffect(() => {
    let alive = true;
    let latestRequest = 0;
    function load() {
      const request = ++latestRequest;
      getMemberXp()
        .catch(() => null)
        .then((xp) => {
          if (!alive || request !== latestRequest || getCachedMember()?.userId !== memberId) return;
          setCachedXp(xp);
          setBalance({ memberId, xp });
        });
    }
    load();
    const unsubscribe = subscribeToMemberStateUpdated(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [memberId]);

  return toSidebarStats(balance.memberId === memberId ? balance.xp : undefined);
}
