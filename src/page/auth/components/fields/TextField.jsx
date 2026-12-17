import "./fields.css";

// 會員表單（註冊、登入、忘記密碼、重設密碼）共用的文字欄位：標籤、輸入框、錯誤、提示。
// 錯誤以 ⚠＋文字＋紅框呈現，不只靠顏色；用 aria-describedby 連到欄位。
// showError=false 時只出紅框、不顯示錯誤文字（例如提示文字已說明規則）。
// 提示文字一直顯示，錯誤出現時排在提示上方。
// trailing 放在輸入框右邊（例如密碼的顯示／隱藏按鈕）
function TextField({
  id,
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  showError = true,
  hint,
  placeholder,
  autoComplete,
  inputMode,
  disabled = false,
  inputRef,
  trailing,
  className = "",
}) {
  const hasError = Boolean(error);
  const errorVisible = hasError && showError;
  const describedBy = [errorVisible && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`text-field ${className}`.trim()}>
      <label className="text-field-label" htmlFor={id}>
        {label}
      </label>
      <div className="text-field-control">
        <input
          ref={inputRef}
          id={id}
          type={type}
          className="text-field-input"
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          aria-invalid={hasError}
          aria-describedby={describedBy}
        />
        {trailing}
      </div>
      {errorVisible && (
        <p id={`${id}-error`} className="text-field-error">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

export default TextField;
