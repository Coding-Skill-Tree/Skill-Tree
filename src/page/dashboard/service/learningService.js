import {
  testEvent,
  testEvent3,
  learningRecords,
  mockUsers,
} from "../data/mockData.js";

// 邏輯：新增學習紀錄
export function addLearningRecords(event) {
  // 取得事件資訊
  const userId = event.userId;
  const activityId = event.activityId;
  const skillNodeId = event.skillNodeId;
  const eventId = event.eventId;
  //  新的學習紀錄
  const newRecord = {
    eventId,
    userId,
    activityId,
    skillNodeId,
    completedAt: new Date(),
  };
  // 執行結果紀錄
  const result = {
    success: false,
    message: null,
    data: null,
  };

  // 判斷紀錄是否已經新增過，如果有就停止新增，回傳重複訊息
  const hasRecord = learningRecords.find(
    (record) => record.eventId === event.eventId,
  );
  if (hasRecord) {
    return {
      ...result,
      message: "發現事件重複，取消新增紀錄",
    };
  }

  // 將新紀錄放進學習紀錄中
  learningRecords.push(newRecord);

  // 回傳新紀錄結果
  return { ...result, success: true, message: "新增成功", data: newRecord };
}

// 邏輯：查詢學習紀錄
export function searchLearningRecord(userId) {
  // 執行結果紀錄
  const result = {
    success: false,
    message: null,
    data: null,
  };

  // 確認會員是否存在
  const member = mockUsers[userId];
  if (member === undefined) {
    return { ...result, message: "會員不存在" };
  }

  // 依照 userId 找出使用者的學習紀錄
  const searchRecords = userId
    ? learningRecords.filter((record) => record.userId === userId)
    : [];
  //  如果沒有紀錄，回傳空陣列
  if (searchRecords.length === 0) {
    return { ...result, success: true, message: "沒有紀錄", data: [] };
  }
  // 依照 completedAt 排序，最新紀錄優先 (先複製陣列，再進行排序)
  const userLearningRecords = [...searchRecords].sort(
    (a, b) => b.completedAt - a.completedAt,
  );
  // 回傳執行結果和查詢結果
  return {
    ...result,
    success: true,
    message: "查詢完成",
    data: userLearningRecords,
  };
}
// console.log("4-1", searchLearningRecord("Alice"));
// console.log("4-2", searchLearningRecord("Bob"));
// console.log("4-3", searchLearningRecord("John"));
// console.log(1, addLearningRecords(testEvent));
// console.log(2, addLearningRecords(testEvent));
// console.log(3, addLearningRecords(testEvent3));

// console.log(5, searchLearningRecord("Nini"));
// console.log("6-1", searchLearningRecord("Alice"));
// console.log("6-2", searchLearningRecord("Bob"));
// console.log("6-3", searchLearningRecord("John"));

// addLearningRecords(testEvent);
// console.log(1, searchLearningRecord("Alice"));
// addLearningRecords(testEvent3);
// console.log(2, searchLearningRecord("Bob"));
// console.log(3, searchLearningRecord("Alice"));
// console.log(4, searchLearningRecord("Nini"));
