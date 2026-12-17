import { useEffect, useRef } from "react";
import "./Modal.css";

// 彈窗：用原生 <dialog> 的 showModal()，
// 開啟時焦點會留在彈窗內，後面的頁面無法操作，也不能點背景關閉；按 Esc 會呼叫 onClose。
// returnFocusRef：關閉後要把焦點交還給哪個元素（例如送出按鈕）。
function Modal({ open, labelId, onClose, returnFocusRef, children }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) {
      dialog.close();
      returnFocusRef?.current?.focus();
    }
  }, [open, returnFocusRef]);

  function handleCancel(event) {
    // 按 Esc 時瀏覽器會觸發 cancel：一律攔下，由 React 狀態決定是否關閉
    event.preventDefault();
    onClose?.();
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal"
      aria-labelledby={labelId}
      onCancel={handleCancel}
    >
      {open && children}
    </dialog>
  );
}

export default Modal;
