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
