import nodemailer from "nodemailer";
import { getRequestRuntime } from "../lib/request-runtime.js";

const smtpKeys = ["SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "SMTP_FROM"];
let transporter;

function smtpValues() {
  return Object.fromEntries(
    [...smtpKeys, "SMTP_PORT"].map((key) => [
      key,
      (process.env[key] || "").trim(),
    ]),
  );
}

export function validateEmailRuntime({ hasEmailBinding = false, allowEmailDisabled = false } = {}) {
  const values = smtpValues();
  const configuredCount = smtpKeys.filter((key) => values[key]).length;
  const hasResendKey = Boolean((process.env.RESEND_API_KEY || "").trim());
  const hasEmailProvider = hasEmailBinding || hasResendKey || configuredCount === smtpKeys.length;
  const production = process.env.NODE_ENV === "production";
  const emailDisabled = allowEmailDisabled;
  if (configuredCount > 0 && configuredCount < smtpKeys.length) {
    throw new Error(`SMTP 設定不完整，需提供：${smtpKeys.join(", ")}`);
  }
  if (production && !hasEmailProvider && !emailDisabled) {
    throw new Error("正式環境必須設定 Cloudflare Email、RESEND_API_KEY 或完整 SMTP 設定");
  }
  if (production && hasEmailProvider && !emailDisabled && !(process.env.EMAIL_FROM?.trim() || values.SMTP_FROM)) {
    throw new Error("正式環境啟用 Email 傳送時必須設定 EMAIL_FROM 或 SMTP_FROM");
  }

  const publicAppUrl = process.env.PUBLIC_APP_URL || "http://localhost:5173";
  let parsedUrl;
  try {
    parsedUrl = new URL(publicAppUrl);
  } catch {
    throw new Error("PUBLIC_APP_URL 必須是有效網址");
  }
  if (production && parsedUrl.protocol !== "https:") {
    throw new Error("正式環境的 PUBLIC_APP_URL 必須使用 HTTPS");
  }
  if (
    values.SMTP_PORT &&
    (!Number.isInteger(Number(values.SMTP_PORT)) ||
      Number(values.SMTP_PORT) < 1 ||
      Number(values.SMTP_PORT) > 65535)
  ) {
    throw new Error("SMTP_PORT 必須是 1 到 65535 的整數");
  }
}

function getTransporter() {
  if (transporter) return transporter;
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = smtpValues();
  const secure =
    process.env.SMTP_SECURE === "true" || Number(SMTP_PORT || 587) === 465;
  transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure,
    requireTLS: process.env.NODE_ENV === "production" && !secure,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
  return transporter;
}

async function deliverEmail(message) {
  const runtime = getRequestRuntime();
  const sender = process.env.EMAIL_FROM?.trim() || smtpValues().SMTP_FROM;
  const resendApiKey = (process.env.RESEND_API_KEY || "").trim();
  const emailBinding = runtime?.email;
  if (runtime?.emailDisabled) {
    throw new Error("Email delivery is disabled for this staging environment.");
  }

  if (emailBinding?.send) {
    if (!sender) throw new Error("EMAIL_FROM is required when Cloudflare Email Sending is enabled.");
    await emailBinding.send({ from: sender, ...message });
    return;
  }

  if (resendApiKey) {
    if (!sender) throw new Error("EMAIL_FROM is required when Resend delivery is enabled.");
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ ...message, from: sender, to: [message.to] }),
    });
    if (!response.ok) throw new Error(`Resend email delivery failed (${response.status}).`);
    return;
  }

  const { SMTP_HOST, SMTP_FROM } = smtpValues();
  if (!SMTP_HOST && process.env.NODE_ENV !== "production") return;
  await getTransporter().sendMail({ from: SMTP_FROM, ...message });
}

export async function sendWelcomeEmail({ to }) {
  const subject = "歡迎加入 Skill Tree";
  const publicAppUrl = process.env.PUBLIC_APP_URL || "http://localhost:5173";
  const text = `嗨！

你的 Skill Tree 帳號已建立，歡迎開始探索技能樹。
前往網站：${publicAppUrl}

Skill Tree 團隊`;

  if (!smtpValues().SMTP_HOST && !process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production" && !getRequestRuntime()?.email) {
    console.info("[DEV EMAIL]", JSON.stringify({ to, subject, text }));
    return;
  }

  await deliverEmail({ to, subject, text });
}

export async function sendAdminInviteEmail({ to, inviteUrl, role }) {
  const roleLabel = role === 'writer' ? '題庫作家' : '題庫與會員管理員';
  const subject = 'Skill Tree 後台管理邀請';
  const text = `你收到 Skill Tree 後台邀請，角色為「${roleLabel}」。\n\n請在 72 小時內開啟以下連結，設定你的後台帳號和密碼：\n${inviteUrl}\n\n如果你沒有預期收到這封信，請忽略即可。`;

  if (!smtpValues().SMTP_HOST && !process.env.RESEND_API_KEY && process.env.NODE_ENV !== 'production' && !getRequestRuntime()?.email) {
    console.info('[DEV EMAIL]', JSON.stringify({ to, subject, text }));
    return;
  }

  await deliverEmail({ to, subject, text });
}

export async function sendPasswordResetCodeEmail({ to, code }) {
  const resetUrl = new URL(
    "/reset-password",
    process.env.PUBLIC_APP_URL || "http://localhost:5173",
  );
  const subject = "Skill Tree 密碼重設驗證碼";
  const text = `你的密碼重設驗證碼是：${code}\n請在 10 分鐘內前往以下頁面，輸入註冊 Email、驗證碼並設定新密碼：\n${resetUrl.toString()}\n若你沒有提出申請，請忽略此信。`;

  if (!smtpValues().SMTP_HOST && !process.env.RESEND_API_KEY && process.env.NODE_ENV !== "production" && !getRequestRuntime()?.email) {
    console.info(
      "[DEV EMAIL]",
      JSON.stringify({ to, subject, code, resetUrl: resetUrl.toString() }),
    );
    return;
  }

  await deliverEmail({ to, subject, text });
}
