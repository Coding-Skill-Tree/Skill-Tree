function shuffle(items, random) {
  const shuffledItems = [...items];
  for (let i = shuffledItems.length - 1; i > 0; i--) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new TypeError('Random source must return a number in [0, 1).');
    }
    const j = Math.floor(value * (i + 1));
    [shuffledItems[i], shuffledItems[j]] = [shuffledItems[j], shuffledItems[i]];
  }
  return shuffledItems;
}

export function selectQuestions(questions, count, random = Math.random) {
  if (!Array.isArray(questions)) {
    throw new TypeError('Questions must be an array.');
  }
  if (!Number.isInteger(count) || count < 0 || count > questions.length) {
    throw new TypeError('Question count must be an integer between zero and the available question count.');
  }
  if (typeof random !== 'function') {
    throw new TypeError('Random source must be a function.');
  }
  if (count === 0) return [];

  if (questions.every((question) => Number.isInteger(question?.progressionLevel))) {
    const questionsByLevel = new Map();
    for (const question of questions) {
      const stageQuestions = questionsByLevel.get(question.progressionLevel) ?? [];
      stageQuestions.push(question);
      questionsByLevel.set(question.progressionLevel, stageQuestions);
    }
    const requiredLevels = Array.from({ length: count }, (_, index) => index + 1);
    if (requiredLevels.every((level) => questionsByLevel.has(level))) {
      return requiredLevels.map((level) => shuffle(questionsByLevel.get(level), random)[0]);
    }
  }

  return shuffle(questions, random).slice(0, count);
}
