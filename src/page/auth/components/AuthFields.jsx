// 註冊、重設密碼等頁共用的欄位元件（外觀是 member/register/RegisterPage.css 的 st-register-* 樣式）。
// 頁面要自己引入 "../../member/register/RegisterPage.css"。
import { useState } from "react";
import { Eye, EyeClosed } from "iconoir-react";

function FieldError({ id, children }) {
  return (
    <p className="st-register-error" id={id}>
      <span aria-hidden="true">⚠</span>
      <span>{children}</span>
    </p>
  );
}

function describedByOf(id, showingError, hint) {
  return [showingError && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
}

// 文字欄位：標籤、輸入框、錯誤（紅框＋⚠＋文字）、提示
export function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  hint,
  autoComplete,
  inputMode,
  inputRef,
  disabled,
  placeholder,
  fieldClass = "",
}) {
  return (
    <div className={`st-register-field ${fieldClass}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        ref={inputRef}
        type={type}
        className="st-register-input"
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        inputMode={inputMode}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={describedByOf(id, Boolean(error), hint)}
      />
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {hint && <p className="st-register-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

// 密碼欄位：右邊的眼睛按鈕切換顯示／隱藏。showError=false 時只出紅框，不顯示錯誤文字（提示文字已說明規則）。
export function PasswordField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  showError = true,
  hint,
  inputRef,
  disabled,
  fieldClass = "",
}) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeClosed : Eye;
  const actionText = `${visible ? "隱藏" : "顯示"}${label}`;
  return (
    <div className={`st-register-field ${fieldClass}`}>
      <label htmlFor={id}>{label}</label>
      <div className="st-register-password-row">
        <input
          id={id}
          ref={inputRef}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          className="st-register-input"
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={describedByOf(id, Boolean(error) && showError, hint)}
        />
        <button
          type="button"
          className="st-register-toggle"
          aria-controls={id}
          aria-label={actionText}
          title={actionText}
          disabled={disabled}
          onClick={() => setVisible((v) => !v)}
        >
          <Icon className="st-register-toggle-icon" aria-hidden="true" focusable="false" />
        </button>
      </div>
      {error && showError && <FieldError id={`${id}-error`}>{error}</FieldError>}
      {hint && <p className="st-register-hint" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
