import { apiRequest } from "./api.js";

function asPrerequisiteIds(skill) {
  if (Array.isArray(skill.prerequisiteSkillIds)) {
    return skill.prerequisiteSkillIds.filter((id) => typeof id === "string");
  }
  return [];
}

export function mapCatalogToSkillMap(catalog) {
  if (
    !catalog ||
    !Array.isArray(catalog.categories) ||
    !Array.isArray(catalog.skills)
  ) {
    throw new Error("技能目錄格式不正確。");
  }

  if (Array.isArray(catalog.tracks)) {
    return {
      catalogVersion: catalog.catalogVersion,
      skills: catalog.tracks.map((track) => ({
        id: track.id,
        name: track.name,
        sortOrder: track.sortOrder,
        description: track.description,
        goal: track.goal,
        intro: track.intro,
        introObjectives: track.introObjectives ?? [],
        units: (track.units ?? []).map((unit) => ({
          id: unit.id,
          title: unit.title,
          sortOrder: unit.sortOrder,
          nodes: (unit.nodes ?? []).map((node) => ({
            ...node,
            prerequisiteSkillIds: Array.isArray(node.prerequisiteSkillIds)
              ? node.prerequisiteSkillIds
              : node.prerequisite
                ? [node.prerequisite]
                : [],
          })),
        })),
      })),
    };
  }

  const skillsByCategory = new Map(
    catalog.categories.map((category) => [category.id, []]),
  );

  for (const item of catalog.skills) {
    const categorySkills = skillsByCategory.get(item.categoryId);
    if (!categorySkills) {
      throw new Error("技能目錄包含不存在的分類。");
    }
    const prerequisites = asPrerequisiteIds(item);
    const learningItems = Array.isArray(item.learningItems)
      ? item.learningItems.filter((value) => typeof value === "string")
      : [];
    const topic = [item.description, ...learningItems]
      .filter((value) => typeof value === "string" && value.trim())
      .join("、");

    categorySkills.push({
      id: item.skillId,
      title: item.title,
      description: item.description,
      prerequisite: prerequisites[0] ?? null,
      prerequisiteSkillIds: prerequisites,
      type: "lesson",
      topic,
      position: item.position ?? { x: 0, y: 0 },
      sortOrder: item.sortOrder,
    });
  }

  const skills = catalog.categories
    .map((category) => {
      const nodes = skillsByCategory.get(category.id) ?? [];
      if (!nodes.length) return null;
      return {
        id: category.id,
        name: category.name,
        description: "技能目錄分類",
        goal: `${category.name}技能節點與前置關係`,
        intro: `${category.name}分類目前有 ${nodes.length} 個技能節點。`,
        introObjectives: [],
        units: [
          {
            id: String(category.sortOrder ?? "01").padStart(2, "0"),
            title: category.name,
            nodes,
          },
        ],
      };
    })
    .filter(Boolean);

  return {
    catalogVersion: catalog.catalogVersion,
    skills,
  };
}

export async function getSkillCatalog(options = {}) {
  const catalog = await apiRequest("/skills", options);
  return mapCatalogToSkillMap(catalog);
}
