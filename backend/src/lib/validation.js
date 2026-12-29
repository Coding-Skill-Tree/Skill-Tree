import { validationError } from './http-error.js';

export function normalizeEmail(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function isValidEmail(value) {
  return value.length <= 100
    && /^[^@\s]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?\.)+(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{2,59})$/iu.test(value);
}

export function isValidPassword(value) {
  return typeof value === 'string' && /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,25}$/.test(value);
}

// 與前端 src/page/member/reset_pwd/utils/validators.js 的 MESSAGES.password 相同
const PASSWORD_MESSAGE = '密碼需由 8 ~ 25 個英文字母與數字組成';

export function validateNewPassword(password, field = 'newPassword') {
  if (isValidPassword(password)) return;
  throw validationError({ [field]: PASSWORD_MESSAGE });
}

export function isValidAdminPassword(password) {
  return typeof password === 'string'
    && password.length >= 12
    && password.length <= 72
    && /[A-Za-z]/u.test(password)
    && /[0-9]/u.test(password);
}

export function validateAdminPassword(password, field = 'newPassword') {
  if (isValidAdminPassword(password)) return;
  throw validationError({ [field]: '管理員密碼需為 12 到 72 個字，且包含英文字母與數字' });
}

export function validateRegistration(email, password) {
  const fields = {};
  if (!isValidEmail(email)) fields.email = '請輸入有效的 Email';
  if (!isValidPassword(password)) {
    fields.password = PASSWORD_MESSAGE;
  }
  if (Object.keys(fields).length) {
    throw validationError(fields);
  }
}

export function validateMemberProfile(username, avatarId) {
  const fields = {};
  const nickname = typeof username === 'string' ? username.trim() : '';
  const nicknameLength = Array.from(nickname).length;
  if (nicknameLength < 2 || nicknameLength > 12) {
    fields.username = '暱稱需為 2 到 12 個字';
  } else if (!/^[\p{Script=Han}A-Za-z0-9_]+$/u.test(nickname)) {
    fields.username = '暱稱只能包含中文、英文、數字與底線';
  }

  if (typeof avatarId !== 'string' || !/^avatar-0[1-6]$/u.test(avatarId)) {
    fields.avatarId = '請選擇有效的角色圖像';
  }

  if (Object.keys(fields).length) throw validationError(fields);
  return { username: nickname, avatarId };
}

export function validateLogin(email, password, username = false) {
  const fields = {};
  if (username) {
    if (typeof email !== 'string' || !/^[a-z0-9_]{3,32}$/i.test(email.trim())) {
      fields.username = '請輸入有效的管理員帳號';
    }
  } else if (!isValidEmail(email)) {
    fields.email = '請輸入有效的 Email';
  }
  if (typeof password !== 'string' || password.length === 0 || password.length > 1024) {
    fields.password = '請輸入密碼';
  }
  if (Object.keys(fields).length) {
    throw validationError(fields);
  }
}
