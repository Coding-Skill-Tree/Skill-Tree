import { useEffect, useRef, useState } from "react";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";

let scriptPromise;
function loadGoogleScript() {
  scriptPromise ||= new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) return resolve();
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { scriptPromise = undefined; reject(new Error("Google script failed")); };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

// Google Identity Services 官方按鈕。onCredential 會收到 ID Token（credential），交給後端驗證。
export default function GoogleButton({ mode = "signin", onCredential, onError, disabled, fallbackClassName }) {
  const holder = useRef(null);
  const callbackRef = useRef(onCredential);
  const errorRef = useRef(onError);
  const [failed, setFailed] = useState(false);

  useEffect(() => { callbackRef.current = onCredential; errorRef.current = onError; });

  useEffect(() => {
    if (!CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogleScript().then(() => {
      if (cancelled || !holder.current) return;
      window.google.accounts.id.initialize({
        client_id: CLIENT_ID,
        callback: (result) => callbackRef.current?.(result.credential),
      });
      window.google.accounts.id.renderButton(holder.current, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        text: mode === "signup" ? "signup_with" : "signin_with",
        shape: "rectangular",
        locale: "zh-TW",
        width: Math.min(400, Math.max(200, holder.current.clientWidth || 320)),
      });
    }).catch(() => {
      if (cancelled) return;
      setFailed(true);
      errorRef.current?.();
    });
    return () => { cancelled = true; };
  }, [mode]);

  if (!CLIENT_ID || failed) {
    return (
      <button className={fallbackClassName} type="button" disabled title={failed ? "Google 載入失敗" : "尚未設定 Google 登入"}>
        {mode === "signup" ? "使用 Google 註冊" : "使用 Google 登入"}
      </button>
    );
  }
  return (
    <div
      ref={holder}
      style={{ display: "flex", justifyContent: "center", minHeight: 44, pointerEvents: disabled ? "none" : undefined, opacity: disabled ? 0.6 : 1 }}
    />
  );
}
