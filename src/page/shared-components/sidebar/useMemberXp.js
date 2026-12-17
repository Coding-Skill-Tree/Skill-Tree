import { useEffect, useState } from "react";
import { getMemberXp } from "../../dashboard/service/memberXpService.js";
import { useMember } from "../memberContext.js";
import { getCachedMember, getCachedXp, setCachedXp } from "./memberCache.js";
import { toSidebarStats } from "./memberStats.js";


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
