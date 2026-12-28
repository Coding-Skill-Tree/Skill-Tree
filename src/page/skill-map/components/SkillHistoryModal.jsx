import { useEffect, useRef } from "react";
import QuizHistoryModal from "../../quiz/components/QuizHistoryModal.jsx";

export default function SkillHistoryModal({ skillId, skillTitle, categoryName, unit, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  function handleClose() {
    dialogRef.current.close();
    onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="skill-history-dialog"
      aria-label="歷史測驗紀錄"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <QuizHistoryModal skillId={skillId} skillTitle={skillTitle} categoryName={categoryName} unit={unit} onClose={handleClose} />
    </dialog>
  );
}
