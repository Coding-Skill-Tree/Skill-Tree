import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { loadSkillCatalog } from "../skill-map/lib/catalog.js";
import PageHeader from "../shared-components/PageHeader.jsx";
import Sidebar from "../shared-components/sidebar/Sidebar.jsx";
import { useSidebarMember } from "../shared-components/sidebar/useSidebarMember.js";
import { getMaterialCategory } from "./materials.js";
import "./learning-materials.css";

function UnitSection({ unit, number, content, sources }) {
  const unitSources = content.sources
    .map((sourceId) => sources[sourceId])
    .filter(Boolean);

  return (
    <section className="material-unit" id={`material-unit-${unit.id}`} aria-labelledby={`material-unit-title-${unit.id}`}>
      <header className="material-unit-heading">
        <p>UNIT {String(number).padStart(2, "0")}</p>
        <h2 id={`material-unit-title-${unit.id}`}>{unit.title}</h2>
        <span>{unit.nodes.length} 個對應節點</span>
      </header>
      <div className="material-unit-body">
        <p className="material-overview">{content.overview}</p>
        <h3>核心觀念</h3>
        <ul className="material-points">
          {content.points.map((point) => <li key={point}>{point}</li>)}
        </ul>
        <h3>範例</h3>
        <pre className="material-code"><code>{content.example}</code></pre>
        <div className="material-practice-grid">
          <section aria-labelledby={`material-practice-${unit.id}`}>
            <h3 id={`material-practice-${unit.id}`}>練習任務</h3>
            <p>{content.practice}</p>
          </section>
          <section aria-labelledby={`material-check-${unit.id}`}>
            <h3 id={`material-check-${unit.id}`}>自我檢核</h3>
            <p>{content.check}</p>
          </section>
        </div>
        <details className="material-node-index">
          <summary>查看對應的課程節點（{unit.nodes.length}）</summary>
          <ol>
            {unit.nodes.map((node) => (
              <li key={node.skillId}>
                <strong>{node.skillId} {node.title}</strong>
                {node.description && <span>{node.description}</span>}
              </li>
            ))}
          </ol>
        </details>
        {unitSources.length > 0 && (
          <div className="material-unit-sources" aria-label="本單元參考來源">
            <span>延伸查證：</span>
            {unitSources.map((source) => (
              <a key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default function LearningMaterialsPage() {
  const { categoryId } = useParams();
  const navigate = useNavigate();
  const member = useSidebarMember();
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const mobileNavToggleRef = useRef(null);
  const [catalogState, setCatalogState] = useState({ status: "loading", catalog: null });
  const material = getMaterialCategory(categoryId);

  useEffect(() => {
    const controller = new AbortController();
    loadSkillCatalog(controller.signal)
      .then((catalog) => {
        if (!controller.signal.aborted) setCatalogState({ status: "ready", catalog });
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalogState({ status: "error", catalog: null });
      });
    return () => controller.abort();
  }, []);

  const track = useMemo(() => {
    const catalog = catalogState.catalog;
    if (!catalog || !material) return null;
    const category = catalog.categories.find((item) => item.id === categoryId);
    if (!category) return null;
    const trackSkills = catalog.skills.filter((skill) => skill.categoryId === categoryId);
    const units = Array.isArray(category.units) ? category.units : [];
    return {
      category,
      units: units.map((unit) => ({
        ...unit,
        nodes: trackSkills
          .filter((skill) => skill.unitId === unit.id)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((skill) => ({ skillId: skill.skillId, title: skill.title, description: skill.description })),
      })),
    };
  }, [catalogState.catalog, categoryId, material]);

  const closeMobileNav = () => {
    setIsMobileNavOpen(false);
    mobileNavToggleRef.current?.focus();
  };

  if (!material) {
    return (
      <div className="learning-materials-page app-layout">
        <Sidebar activePage="map" {...member} showLogout isMobileNavOpen={isMobileNavOpen} onCloseMobileNav={closeMobileNav} />
        <main className="main-content" id="main-content">
          <PageHeader title="找不到這份主教材" description="請回到技能地圖選擇一條學習路線。" eyebrow="LEARNING MATERIAL" onOpenMobileNav={() => setIsMobileNavOpen(true)} mobileNavToggleRef={mobileNavToggleRef} avatarSrc={member.avatar?.image ?? null} />
          <button type="button" className="material-back-button" onClick={() => navigate("/skillmap")}>回到學習地圖</button>
        </main>
      </div>
    );
  }

  return (
    <div className="learning-materials-page app-layout">
      <Sidebar
        activePage="map"
        {...member}
        showLogout
        isMobileNavOpen={isMobileNavOpen}
        onCloseMobileNav={closeMobileNav}
      />
      <main className="main-content" id="main-content">
        <PageHeader
          title={material.title}
          description={material.subtitle}
          eyebrow={`${categoryId.toUpperCase()} LEARNING MATERIAL`}
          onOpenMobileNav={() => setIsMobileNavOpen(true)}
          mobileNavToggleRef={mobileNavToggleRef}
          avatarSrc={member.avatar?.image ?? null}
        />
        <article className="learning-material">
          <button type="button" className="material-back-button" onClick={() => navigate(`/skillmap?category=${encodeURIComponent(categoryId)}`)}>
            ← 回到學習地圖
          </button>
          {catalogState.status === "loading" && <p className="material-notice" role="status">正在載入課程單元與節點對應…</p>}
          {catalogState.status === "error" && <p className="material-notice material-error" role="alert">課程目錄暫時無法載入。請返回學習地圖並稍後重試。</p>}
          {catalogState.status === "ready" && !track && <p className="material-notice" role="alert">目前找不到這條路線的課程資料，請返回學習地圖。</p>}
          {track && (
            <>
              <section className="material-intro" aria-labelledby="material-intro-title">
                <p className="material-track-label">{track.category.name} 路線 · {track.units.length} 個單元 · {track.units.reduce((sum, unit) => sum + unit.nodes.length, 0)} 個節點</p>
                <h2 id="material-intro-title">先理解全貌，再逐節練習</h2>
                <p>{material.introduction}</p>
                <h3>完成本路線後，你可以</h3>
                <ul>{material.outcomes.map((outcome) => <li key={outcome}>{outcome}</li>)}</ul>
                {material.editorialNote && <p className="material-editorial-note">教材與版本說明：{material.editorialNote}</p>}
                {material.translationNote && <p className="material-translation-note">{material.translationNote}</p>}
              </section>
              <nav className="material-toc" aria-label={`${track.category.name} 主教材單元`}>
                <h2>本教材單元</h2>
                <ol>
                  {track.units.map((unit, index) => (
                    <li key={unit.id}><a href={`#material-unit-${unit.id}`}>{String(index + 1).padStart(2, "0")} {unit.title}</a></li>
                  ))}
                </ol>
              </nav>
              <div className="material-units">
                {track.units.map((unit, index) => {
                  const content = material.units[unit.id];
                  if (!content) return null;
                  return <UnitSection key={unit.id} unit={unit} number={index + 1} content={content} sources={material.sources} />;
                })}
              </div>
              <section className="material-sources" aria-labelledby="material-sources-title">
                <h2 id="material-sources-title">官方與權威參考來源</h2>
                <p>教材以原創繁體中文整理概念；以下是各單元可回查的官方或權威來源，並依原文語言標示。若規格、框架或工具文件更新，請以來源中的最新版為準。</p>
                <ul>
                  {Object.entries(material.sources).map(([sourceId, source]) => (
                    <li key={sourceId}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>
                  ))}
                </ul>
                <p className="material-review-date">來源核對日期：2026-12-13</p>
                <p className="material-source-scope">本頁是 Skill Tree 團隊自編主教材，不代表任何機構核定的證照課程或考題；若用於應考，仍須另依該證照最新官方範圍核對。</p>
              </section>
            </>
          )}
        </article>
      </main>
    </div>
  );
}
