// 「成長紀錄」卡片的示意圖：小型等級卡（頭像、等級、經驗條），內容是固定的示範資料。
import avatar01 from "../../onboarding/assets/avatars/avatar-01.svg";

const DEMO = { name: "前端學習者", level: "Lv.12", xp: 3420, xpMax: 4000 };

function GrowthThumbnail({ label }) {
  const percent = Math.round((DEMO.xp / DEMO.xpMax) * 100);
  return (
    <div className="feature-thumbnail" role="img" aria-label={label}>
      <div className="feature-thumbnail-card">
        <div className="growth-card-head">
          <img className="growth-card-avatar" src={avatar01} alt="" width="40" height="40" />
          <div className="growth-card-info">
            <p className="growth-card-row">
              <strong>{DEMO.name}</strong>
              <span className="growth-card-level">{DEMO.level}</span>
            </p>
            <p className="growth-card-xp">
              {DEMO.xp.toLocaleString("en-US")} / {DEMO.xpMax.toLocaleString("en-US")} XP
            </p>
          </div>
        </div>
        <div className="growth-card-bar">
          <span style={{ width: `${percent}%` }} />
        </div>
        <p className="growth-card-cheer">今天學一點，明天的你會更強！</p>
      </div>
    </div>
  );
}

export default GrowthThumbnail;
