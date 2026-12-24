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
      firstPassXp: item.firstPassXp,
      availableQuestionCount: item.availableQuestionCount,
      requiredQuestionCount: item.requiredQuestionCount,
      prerequisite: prerequisites[0] ?? null,
      prerequisiteSkillIds: prerequisites,
      nodeType: ["lesson", "unit-challenge", "final-challenge"].includes(item.nodeType)
        ? item.nodeType
        : "lesson",
      type: ["lesson", "unit-challenge", "final-challenge"].includes(item.nodeType)
        ? item.nodeType
        : "lesson",
      tutorial: item.tutorial ?? null,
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
        description: category.description ?? "",
        goal: category.goal ?? "",
        intro: category.intro ?? "",
        introObjectives: Array.isArray(category.introObjectives)
          ? category.introObjectives.filter((value) => typeof value === "string")
          : [],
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

export async function getSkillNode(skillId, options = {}) {
  const catalog = await apiRequest("/skills", options);
  if (!Array.isArray(catalog?.categories) || !Array.isArray(catalog?.skills)) {
    throw new Error("技能目錄格式不正確。");
  }
  const skill = catalog.skills.find((item) => item?.skillId === skillId);
  if (!skill) return null;
  const category = catalog.categories.find((item) => item.id === skill.categoryId);
  if (!category) throw new Error("技能節點所屬分類不存在。");
  return {
    ...skill,
    categoryName: category.name,
    unit: category.units?.find((unit) => unit.id === skill.unitId),
    learningItems: Array.isArray(skill.learningItems)
      ? skill.learningItems.filter((value) => typeof value === "string")
      : [],
  };
}
