// Keep the API's stable skillId as the node identifier for map and progress data.
export function toSkillNodes(catalog) {
  const categoriesById = new Map(
    catalog.categories.map((category) => [category.id, category]),
  );
  const seenIds = new Set();

  return catalog.skills.map((skill) => {
    const category = skill && categoriesById.get(skill.categoryId);
    if (
      !skill ||
      !category ||
      seenIds.has(skill.skillId) ||
      typeof skill.title !== "string" ||
      typeof skill.description !== "string" ||
      !["lesson", "unit-challenge", "final-challenge"].includes(skill.nodeType) ||
      !Number.isSafeInteger(skill.firstPassXp) ||
      skill.firstPassXp < 0 ||
      !Number.isSafeInteger(skill.availableQuestionCount) ||
      skill.availableQuestionCount < 0 ||
      !Number.isSafeInteger(skill.requiredQuestionCount) ||
      skill.requiredQuestionCount < 1 ||
      !Array.isArray(skill.learningItems) ||
      !skill.learningItems.every((item) => typeof item === "string") ||
      !Number.isInteger(skill.position?.x) ||
      !Number.isInteger(skill.position?.y) ||
      !Number.isInteger(skill.catalogVersion) ||
      !Number.isInteger(skill.sortOrder) ||
      !Array.isArray(skill.prerequisiteSkillIds) ||
      !skill.prerequisiteSkillIds.every((id) => typeof id === "string")
    ) {
      throw new Error("技能節點資料格式錯誤");
    }

    seenIds.add(skill.skillId);
    return {
      skillId: skill.skillId,
      title: skill.title,
      description: skill.description,
      categoryId: category.id,
      categoryName: category.name,
      unitId: typeof skill.unitId === "string" ? skill.unitId : null,
      nodeType: skill.nodeType,
      firstPassXp: skill.firstPassXp,
      availableQuestionCount: skill.availableQuestionCount,
      requiredQuestionCount: skill.requiredQuestionCount,
      learningItems: skill.learningItems,
      position: skill.position,
      catalogVersion: skill.catalogVersion,
      sortOrder: skill.sortOrder,
      prerequisiteSkillIds: skill.prerequisiteSkillIds,
    };
  });
}

export function groupSkillNodesByUnit(units, nodes) {
  const orderedUnits = (Array.isArray(units) ? units : [])
    .filter((unit) => typeof unit?.id === "string" && unit.id.length > 0
      && typeof unit.title === "string" && unit.title.trim().length > 0
      && Number.isSafeInteger(unit.sortOrder))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));
  const groups = new Map(orderedUnits.map((unit) => [unit.id, { ...unit, nodes: [] }]));
  const unassigned = { id: null, title: "其他節點", nodes: [] };

  for (const node of nodes) {
    const group = groups.get(node.unitId) ?? unassigned;
    group.nodes.push(node);
  }

  return [...groups.values(), unassigned].filter((group) => group.nodes.length > 0);
}
