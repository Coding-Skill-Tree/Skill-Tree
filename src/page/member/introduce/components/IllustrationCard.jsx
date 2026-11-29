// 共用卡片：上方示意圖或縮圖元件 preview（16:9），下方標題、說明，可附一個範例數值。
function IllustrationCard({ image, imageAlt, preview, title, description }) {
  return (
    <article className="illustration-card">
      {preview ? (
        <div className="illustration-preview">{preview}</div>
      ) : (
        <img className="illustration-image" src={image} alt={imageAlt} width="320" height="180" loading="lazy" />
      )}
      <div className="illustration-body">
        <h3 className="illustration-title">{title}</h3>
        <p className="illustration-description">{description}</p>
      </div>
    </article>
  );
}

export default IllustrationCard;
