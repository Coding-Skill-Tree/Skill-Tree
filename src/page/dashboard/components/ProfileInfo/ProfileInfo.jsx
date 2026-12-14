import ImageExample from "../../../../assets/profile-image-example.png";
import "./ProfileInfo.css";

function formatJoinDate(value) {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return null;
  return new Intl.DateTimeFormat("zh-TW", { dateStyle: "medium" }).format(new Date(value));
}

const ProfileInfo = ({ member, avatar }) => {
  const name = member?.username || "前端學習者";
  const joinedAt = formatJoinDate(member?.createdAt);

  return (
    <article className="profile-card">
      <img
        className="profile-avatar"
        src={avatar?.image ?? ImageExample}
        alt={name}
      />
      <div className="profile-info-text">
        <h2>{name}</h2>
        {member?.email && (
          <p className="profile-detail">
            <span aria-hidden="true">✉</span>
            {member.email}
          </p>
        )}
        {joinedAt && (
          <p className="profile-detail">
            <span aria-hidden="true">◷</span>加入時間：{joinedAt}
          </p>
        )}
      </div>
    </article>
  );
};

export default ProfileInfo;
