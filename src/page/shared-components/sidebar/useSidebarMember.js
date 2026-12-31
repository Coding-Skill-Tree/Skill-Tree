import { AVATARS } from "../../member/onboarding/data/characterOptions.js";
import { useMember } from "../memberContext.js";
import { useMemberXp } from "./useMemberXp.js";


export function useSidebarMember(options) {
  const { user } = useMember();
  const stats = useMemberXp(options);

  return {
    user,
    nickname: user?.username || "前端學習者",
    avatar: AVATARS.find((a) => a.id === user?.avatarId) ?? null,
    stats,
  };
}
