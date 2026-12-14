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
  const shuffledQuestions = [...questions];
  for (let i = shuffledQuestions.length - 1; i > 0; i--) {
    const value = random();
    if (!Number.isFinite(value) || value < 0 || value >= 1) {
      throw new TypeError('Random source must return a number in [0, 1).');
    }
    const j = Math.floor(value * (i + 1));
    const temp = shuffledQuestions[i];
    shuffledQuestions[i] = shuffledQuestions[j];
    shuffledQuestions[j] = temp;
  }
  const selectedQuestions = shuffledQuestions.slice(0, count);
  return selectedQuestions;
}
