import { useEffect, useState } from "react";
import { getMemberXp } from "../../dashboard/service/memberXpService.js";
import { getCachedXp, setCachedXp } from "./memberCache.js";
import { toSidebarStats } from "./memberStats.js";
import { subscribeToMemberStateUpdated } from "../../../services/memberStateEvents.js";

// sidebar 的等級與累積經驗值，來自後端 GET /api/me/xp，回傳 { level, xp }。
// 載入中、未登入或讀取失敗時是 { level: "—", xp: "—" }，不顯示錯誤、不導頁。
// 儀錶板完成學習後會發出 "xp-updated"，收到就重新讀取。
// 訪客頁（/demo）不可使用：這裡會讀取會員資料。
export function useMemberXp() {
  const [totalXp, setTotalXp] = useState(getCachedXp);

  useEffect(() => {
    let alive = true;
    function load() {
      getMemberXp()
        .catch(() => null)
        .then((xp) => {
          // 資料回來前就換頁也要記住，下一頁才不會又是占位
          setCachedXp(xp);
          if (alive) setTotalXp(xp);
        });
    }
    load();
    const unsubscribe = subscribeToMemberStateUpdated(load);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return toSidebarStats(totalXp);
}
