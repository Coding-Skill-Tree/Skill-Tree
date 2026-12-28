import { apiRequest } from "./api.js";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu;

export function createQuizIdempotencyKey() {
  if (typeof globalThis.crypto?.randomUUID !== "function") {
    throw new Error("此瀏覽器無法安全產生測驗請求 ID。");
  }
  return globalThis.crypto.randomUUID();
}
// ============ API01 建立測驗 ============
export function startQuizAttempt(skillId, idempotencyKey) {
  if (
    typeof skillId !== "string" ||
    !skillId.trim() ||
    skillId !== skillId.trim()
  ) {
    throw new TypeError("skillId 必須是沒有前後空白的非空字串。");
  }
  if (
    typeof idempotencyKey !== "string" ||
    !UUID_PATTERN.test(idempotencyKey)
  ) {
    throw new TypeError("請提供 UUID 格式的 Idempotency-Key。");
  }

  return apiRequest("/quizzes/attempts", {
    method: "POST",
    headers: { "Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ skillId }),
  });
}

// ============ API02 取得測驗題目與作答 ============
export function getQuizAttempt(attemptId) {
  return apiRequest(`/quizzes/attempts/${encodeURIComponent(attemptId)}`);
}

// ============ API03 儲存單題答案（正式結算前可修改） ============
export function submitQuizAnswer(attemptId, ordinal, selectedChoices) {
  return apiRequest(
    `/quizzes/attempts/${encodeURIComponent(attemptId)}/answers`,
    {
      method: "POST",
      body: JSON.stringify({ ordinal, selectedChoices }),
    },
  );
}

// ============ API04 正式測驗結算 ============
export function completeQuizAttempt(attemptId) {
  return apiRequest(
    `/quizzes/attempts/${encodeURIComponent(attemptId)}/complete`,
    {
      method: "POST",
    },
  );
}

// ============ API05 正式成績與解析 ============
export function getQuizResult(attemptId) {
  return apiRequest(
    `/quizzes/attempts/${encodeURIComponent(attemptId)}/result`,
    {
      method: "GET",
    },
  );
}
