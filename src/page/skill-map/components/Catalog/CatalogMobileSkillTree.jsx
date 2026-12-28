import { CATEGORY_ICONS } from "../../lib/catalogMap.js";
import { TREE_TRACKS } from "../../lib/catalogTree.js";
import Icon from "../Icon.jsx";

// Coordinates follow the compact grid's five 78px rows and percentage columns.
const ROUTES = [
  ["start", "html", "M153.6 61 V86"],
  ["start", "git", "M153.6 61 V68 H307 V273 H297"],
  ["html", "css", "M153.6 143 V156 H80 V164"],
  ["html", "javascript", "M153.6 143 V156 H227.2 V164"],
  ["css", "react", "M80 221 V242"],
  ["javascript", "react", "M227.2 221 V234 H93 V242"],
  ["react", "finish", "M80 299 V314 H145 V324"],
  ["git", "finish", "M227.2 299 V314 H163 V324"],
];

function MobileTrack({ group, activeCategoryId, onSelectCategory }) {
  const { category, progress } = group;
  return (
    <button
      className="catalog-mobile-tree-track"
      type="button"
      data-track={category.id}
      data-current={activeCategoryId === category.id}
      onClick={() => onSelectCategory(category.id)}
    >
      <Icon name={CATEGORY_ICONS[category.id] ?? "map"} className="catalog-tree-icon" />
      <span className="catalog-mobile-tree-track-copy">
        <strong>{category.name}</strong>
        <span>{progress.completed ?? "—"} / {progress.total}</span>
      </span>
    </button>
  );
}

export default function CatalogMobileSkillTree({ groups, activeCategoryId, onSelectCategory }) {
  const groupById = new Map(groups.map((group) => [group.category.id, group]));
  const tracks = TREE_TRACKS.map((id) => groupById.get(id)).filter(Boolean);
  const otherGroups = groups.filter(({ category }) => !TREE_TRACKS.includes(category.id));
  const visibleIds = new Set(["start", "finish", ...tracks.map(({ category }) => category.id)]);

  function renderTrack(group) {
    return (
      <MobileTrack
        key={group.category.id}
        group={group}
        activeCategoryId={activeCategoryId}
        onSelectCategory={onSelectCategory}
      />
    );
  }

  return (
    <div className="catalog-mobile-tree">
      {tracks.length > 0 && (
        <div className="catalog-mobile-tree-grid">
          <svg className="catalog-tree-links" viewBox="0 0 320 390" preserveAspectRatio="none" aria-hidden="true">
            {ROUTES.filter(([from, to]) => visibleIds.has(from) && visibleIds.has(to)).map(([from, to, path]) => (
              <path key={from + ":" + to} d={path} className="catalog-tree-line" />
            ))}
          </svg>
          <div className="catalog-tree-milestone" data-track="start">
            <Icon name="flag" className="catalog-tree-icon" /> 前端冒險起點
          </div>
          {tracks.map(renderTrack)}
          <div className="catalog-tree-milestone" data-track="finish">
            <Icon name="badge" className="catalog-tree-icon" /> 前端觀念精通
          </div>
        </div>
      )}
      {otherGroups.length > 0 && <div className="catalog-mobile-tree-other">{otherGroups.map(renderTrack)}</div>}
    </div>
  );
}
