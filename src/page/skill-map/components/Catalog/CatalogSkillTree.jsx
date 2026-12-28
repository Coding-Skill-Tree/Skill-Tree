import { useId, useLayoutEffect, useRef, useState } from "react";
import { getTrackPreview, getTreeRoutes, TREE_TRACKS } from "../../lib/catalogTree.js";
import CatalogRouteGroup from "./CatalogRouteGroup.jsx";
import Icon from "../Icon.jsx";
import "../../style/catalog-skill-tree.css";

function TreeTrack({ group, number, selectedId, onSelectNode, completedSkillIds, placed }) {
  const [expanded, setExpanded] = useState(false);
  const contentId = useId();
  const preview = getTrackPreview(group.units, completedSkillIds);
  const hiddenCount = group.nodes.length - preview.length;
  const visibleNodeIds = expanded ? undefined : new Set(preview.map((node) => node.skillId));

  function toggleTrack(event) {
    if (expanded) {
      // Keep the control in view when collapsing a long track near its end.
      const toggle = event.currentTarget;
      window.requestAnimationFrame(() => toggle.scrollIntoView({ block: "nearest", inline: "nearest" }));
    }
    setExpanded(!expanded);
  }

  return (
    <div className="catalog-tree-track" data-track={placed ? group.category.id : undefined}>
      <div id={contentId}>
        <CatalogRouteGroup
          group={group}
          number={number}
          selectedId={selectedId}
          onSelectNode={onSelectNode}
          completedSkillIds={completedSkillIds}
          treePreview={visibleNodeIds}
          treeMode
          showCategoryLabel={false}
        />
      </div>
      {hiddenCount > 0 && (
        <button
          type="button"
          className="catalog-tree-toggle"
          aria-expanded={expanded}
          aria-controls={contentId}
          onClick={toggleTrack}
        >
          <span className="catalog-tree-chevron" aria-hidden="true" />
          {expanded ? "收合關卡" : `展開其餘 ${hiddenCount} 個關卡`}
          <span className="sr-only">（{group.category.name}）</span>
        </button>
      )}
    </div>
  );
}

function TreeMilestone({ id, icon, children }) {
  return (
    <div className="catalog-tree-milestone" data-track={id}>
      <Icon name={icon} className="catalog-tree-icon" />
      <span>{children}</span>
    </div>
  );
}

export default function CatalogSkillTree({ groups, selectedId, onSelectNode, completedSkillIds }) {
  const markerId = useId();
  const gridRef = useRef(null);
  const [routes, setRoutes] = useState([]);
  const mainTracks = groups.filter(({ category }) => TREE_TRACKS.slice(0, -1).includes(category.id));
  const git = groups.find(({ category }) => category.id === "git");
  const otherGroups = groups.filter(({ category }) => !TREE_TRACKS.includes(category.id));
  const layoutKey = JSON.stringify(groups.map(({ category }) => category.id));

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const tracks = [...grid.querySelectorAll("[data-track]")];

    function measureRoutes() {
      const origin = grid.getBoundingClientRect();
      if (origin.width === 0) return;
      const boxes = Object.fromEntries(tracks.map((track) => {
        const rect = track.getBoundingClientRect();
        return [track.dataset.track, {
          x: rect.left - origin.left + rect.width / 2,
          top: rect.top - origin.top,
          bottom: rect.bottom - origin.top,
        }];
      }));
      const measured = getTreeRoutes(boxes);
      setRoutes((previous) => (
        previous.length === measured.length &&
        previous.every((route, index) => route.path === measured[index].path)
          ? previous
          : measured
      ));
    }

    const frame = window.requestAnimationFrame(measureRoutes);
    const observer = new ResizeObserver(measureRoutes);
    observer.observe(grid);
    tracks.forEach((track) => observer.observe(track));
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [layoutKey]);

  function renderTrack(group, placed) {
    return (
      <TreeTrack
        key={group.category.id}
        group={group}
        number={groups.indexOf(group) + 1}
        selectedId={selectedId}
        onSelectNode={onSelectNode}
        completedSkillIds={completedSkillIds}
        placed={placed}
      />
    );
  }

  return (
    <div className="catalog-tree">
      {(mainTracks.length > 0 || git) && (
        <div className="catalog-tree-grid" ref={gridRef}>
          <svg className="catalog-tree-links" aria-hidden="true">
            <defs>
              <marker
                id={markerId}
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="10"
                markerHeight="10"
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d="M2 1 L9 5 L2 9" className="catalog-tree-arrow" />
              </marker>
            </defs>
            {routes.map(({ from, to, path }) => (
              <path
                key={from + ":" + to}
                className="catalog-tree-line"
                data-from={from}
                data-to={to}
                d={path}
                markerEnd={"url(#" + markerId + ")"}
              />
            ))}
          </svg>
          <TreeMilestone id="start" icon="flag">前端冒險起點</TreeMilestone>
          <div className="catalog-tree-main">
            {mainTracks.map((group) => renderTrack(group, true))}
          </div>
          {git && renderTrack(git, true)}
          <TreeMilestone id="finish" icon="badge">前端觀念精通</TreeMilestone>
        </div>
      )}
      {otherGroups.length > 0 && (
        <section className="catalog-tree-other">
          <h3>其他學習分類</h3>
          <div className="catalog-tree-other-tracks">
            {otherGroups.map((group) => renderTrack(group, false))}
          </div>
        </section>
      )}
    </div>
  );
}
