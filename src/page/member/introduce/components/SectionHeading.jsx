import Adaptive from "./Adaptive.jsx";

// 區塊標題：英文小標＋中文標題
function SectionHeading({ id, eyebrow, tone = "primary", title }) {
  return (
    <header className="section-heading">
      <p className={`section-eyebrow tone-${tone}`}>
        {typeof eyebrow === "string" ? eyebrow : <Adaptive text={eyebrow} />}
      </p>
      <h2 id={id} className="section-title">
        {title}
      </h2>
    </header>
  );
}

export default SectionHeading;
