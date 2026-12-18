import { useState } from "react";
import { Eye, EyeClosed } from "iconoir-react";
import TextField from "./TextField.jsx";

// 密碼欄位：預設隱藏內容，右邊的眼睛按鈕可切換顯示／隱藏。
// autoComplete：登入頁傳 "current-password"，註冊、重設密碼用預設的 "new-password"。
function PasswordField({ id, label, disabled = false, autoComplete = "new-password", ...rest }) {
  const [visible, setVisible] = useState(false);
  const actionText = `${visible ? "隱藏" : "顯示"}${label}`;
  const Icon = visible ? EyeClosed : Eye;

  return (
    <TextField
      {...rest}
      id={id}
      label={label}
      type={visible ? "text" : "password"}
      autoComplete={autoComplete}
      disabled={disabled}
      trailing={
        <button
          type="button"
          className="text-field-toggle"
          aria-label={actionText}
          title={actionText}
          aria-controls={id}
          disabled={disabled}
          onClick={() => setVisible((v) => !v)}
        >
          <Icon className="text-field-toggle-icon" aria-hidden="true" focusable="false" />
        </button>
      }
    />
  );
}

export default PasswordField;
