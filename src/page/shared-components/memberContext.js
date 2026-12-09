import { createContext, useContext } from "react";

// RequireMember 確認登入後，把會員資料放在這裡給底下的頁面用，
// 頁面不必各自再打一次 /me。
// 值：{ user, updateMember }；updateMember(新的會員資料) 會同步更新暫存與畫面（例如改完暱稱）。
export const MemberContext = createContext(null);

export function useMember() {
  const value = useContext(MemberContext);
  if (!value) throw new Error("useMember 必須在 RequireMember 裡面使用");
  return value;
}
