import "./fields.css";
function TextField({
  id,
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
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
  const describedBy = [hasError && `${id}-error`, !hasError && hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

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
      {hasError && (
        <p id={`${id}-error`} className="text-field-error">
          <span aria-hidden="true">⚠</span>
          <span>{error}</span>
        </p>
      )}
      {!hasError && hint && (
        <p id={`${id}-hint`} className="text-field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

export default TextField;
