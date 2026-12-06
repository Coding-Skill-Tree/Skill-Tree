import { useEffect, useState } from "react";
import { getMe } from "../../services/memberAuth.js";
import { AVATARS } from "../member/onboarding/data/characterOptions.js";

// 回傳登入會員的角色圖；未登入、尚未選角色或讀取失敗時回傳 null。
// enabled 為 false 時不呼叫 API（呼叫端自己提供頭像）。
export function useMemberAvatar(enabled) {
  const [image, setImage] = useState(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;
    getMe()
      .then((user) => {
        if (alive) setImage(AVATARS.find((a) => a.id === user.avatarId)?.image ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [enabled]);

  return image;
}
