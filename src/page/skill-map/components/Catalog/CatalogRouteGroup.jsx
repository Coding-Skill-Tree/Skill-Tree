import { Fragment } from "react";
import CatalogUnitNodes from "./CatalogUnitNodes.jsx";

export default function CatalogRouteGroup({
  group,
  number,
  selectedId,
  onSelectNode,
  completedSkillIds,
}) {
  const { category, nodes, units } = group;
  const unitCount = units.filter((unit) => unit.id !== null).length;

  return (
    <section
      className="catalog-route-group"
      aria-labelledby={`catalog-group-${category.id}`}
    >
      <header className="catalog-category-header">
        <div className="catalog-category-heading">
          <p className="catalog-category-label">
            CATEGORY {String(number).padStart(2, "0")}
          </p>
          <h3 id={`catalog-group-${category.id}`}>{category.name}</h3>
        </div>
        <p className="catalog-category-count">
          {unitCount > 0 && `${unitCount} 個單元 · `}
          {nodes.length} 個節點
        </p>
      </header>
      {units.map((unit, index) => {
        const unitKey = unit.id === null ? "unassigned" : `unit-${unit.id}`;
        const headingId = `catalog-${category.id}-${unitKey}`;
        const unitNodes = (
          <CatalogUnitNodes
            nodes={unit.nodes}
            previousNode={units[index - 1]?.nodes.at(-1)}
            nextNode={units[index + 1]?.nodes[0]}
            selectedId={selectedId}
            onSelectNode={onSelectNode}
            completedSkillIds={completedSkillIds}
          />
        );

        if (unitCount === 0)
          return <Fragment key={unitKey}>{unitNodes}</Fragment>;

        return (
          <section
            key={unitKey}
            className="catalog-route-unit"
            aria-labelledby={headingId}
          >
            <header className="catalog-unit-header">
              <div className="catalog-unit-heading">
                {unit.id !== null && (
                  <p className="catalog-unit-label">
                    單元 {String(unit.sortOrder).padStart(2, "0")}
                  </p>
                )}
                <h4 id={headingId}>{unit.title}</h4>
              </div>
              <p className="catalog-unit-count">{unit.nodes.length} 個節點</p>
            </header>
            {unitNodes}
          </section>
        );
      })}
    </section>
  );
}
