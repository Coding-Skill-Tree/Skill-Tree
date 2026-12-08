// 假資料：由C傳過來的事件
export const testEvent = {
  eventId: "event-001",
  userId: "Alice",
  skillNodeId: "JS",
  isFirstPass: true,
  activityId: "JS-003",
};
export const testEvent2 = {
  eventId: "event-002",
  userId: "Nini",
  skillNodeId: "CSS",
  isFirstPass: true,
  activityId: "CSS-002",
};
export const testEvent3 = {
  eventId: "event-003",
  userId: "Bob",
  skillNodeId: "CSS",
  isFirstPass: true,
  activityId: "CSS-002",
};

// 假會員資料
export const mockUsers = {
  Alice: {
    userId: "Alice",
    name: "Alice",
    email: "matt02416@gmail.com",
    startDate: "2026-11-26",
    totalXp: 0,
  },
  Bob: {
    userId: "Bob",
    name: "Bob",
    email: "bob@gmail.com",
    startDate: "2026-11-27",
    totalXp: 0,
  },
  John: {
    userId: "John",
    name: "John",
    email: "haha@gmail.com",
    startDate: "2026-11-28",
    totalXp: 0,
  },
  Donkey: {
    userId: "Donkey",
    name: "Donkey",
    email: "mimi@gmail.com",
    startDate: "2026-11-29",
    totalXp: 0,
  },
};

// 保存xp紀錄：userId、xp、skillNodeId、eventId、isFirstPass
export const xpRecords = [];
/*
  {
    eventId: "event-001",
    userId: "alice",
    status: "success",
    xp: 15,
    skillNodeId: "JS-001",
    isFirstPass: true,
  },
*/

// 保存事件紀錄：eventId、userId、status、xp、error、processedAt
export const eventRecords = [];

/*
  {
    eventId: "event-001",
    userId: "alice",
    status: "success",
    xp: 15,
    error: null,
    processedAt: new Date(),
    retryCount: 1,
    lastAttemptAt: new Date()
    skillNodeId: "JS-001",
    isFirstPass: true,
  },
*/

export const learningRecords = [
  {
    eventId: "event-004",
    userId: "Alice",
    activityId: "CSS-001",
    skillNodeId: "CSS",
    completedAt: new Date("2026-11-22"),
  },
  {
    eventId: "event-005",
    userId: "Alice",
    activityId: "CSS-002",
    skillNodeId: "CSS",
    completedAt: new Date("2026-11-23"),
  },
  {
    eventId: "event-006",
    userId: "Alice",
    activityId: "CSS-003",
    skillNodeId: "CSS",
    completedAt: new Date("2026-11-24"),
  },
  {
    eventId: "event-007",
    userId: "Bob",
    activityId: "CSS-002",
    skillNodeId: "CSS",
    completedAt: new Date("2026-11-25"),
  },
  {
    eventId: "event-008",
    userId: "Bob",
    activityId: "HTML-001",
    skillNodeId: "HTML",
    completedAt: new Date("2026-11-26"),
  },
  {
    eventId: "event-009",
    userId: "Bob",
    activityId: "JS-002",
    skillNodeId: "JS",
    completedAt: new Date("2026-11-27"),
  },
  {
    eventId: "event-010",
    userId: "John",
    activityId: "HTML-002",
    skillNodeId: "HTML",
    completedAt: new Date("2026-11-28"),
  },
  {
    eventId: "event-011",
    userId: "John",
    activityId: "HTML-003",
    skillNodeId: "HTML",
    completedAt: new Date("2026-11-29"),
  },
  {
    eventId: "event-012",
    userId: "John",
    activityId: "JS-001",
    skillNodeId: "JS",
    completedAt: new Date("2026-11-30"),
  },
];

console.log(!mockUsers["Alice"]);
console.log(mockUsers["Nini"]);
