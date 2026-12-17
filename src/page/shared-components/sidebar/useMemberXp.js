import { useEffect, useState } from "react";
import { getMemberXp } from "../../dashboard/service/memberXpService.js";
import { useMember } from "../memberContext.js";
import { getCachedMember, getCachedXp, setCachedXp } from "./memberCache.js";
import { toSidebarStats } from "./memberStats.js";

// sidebar 的等級與累積經驗值，來自後端 GET /api/me/xp，回傳 { level, xp }。
// 載入中、未登入或第一次讀取就失敗時是 { level: "—", xp: "—" }，不顯示錯誤、不導頁；
// 之後重抓失敗則保留上一次成功讀到的數值。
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
      .then(
        (xp) => ({ ok: true, xp }),
        () => ({ ok: false }),
      )
      .then(({ ok, xp }) => {
        if (!alive || getCachedMember()?.userId !== memberId) return;
        if (ok) {
          setCachedXp(xp);
          setBalance({ memberId, xp });
          return;
        }
        // 重抓失敗（例如網路暫時斷線）時保留已顯示的經驗值；只有從未讀到過才顯示「—」。
        if (typeof getCachedXp() !== "number") setCachedXp(null);
        setBalance((previous) =>
          previous.memberId === memberId && typeof previous.xp === "number"
            ? previous
            : { memberId, xp: null },
        );
      });
    return () => {
      alive = false;
    };
  }, [memberId, memberDataRevision]);

  return toSidebarStats(balance.memberId === memberId ? balance.xp : undefined);
}
