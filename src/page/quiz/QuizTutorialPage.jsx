import { useParams, useNavigate } from "react-router";
import QuizTutorialModal from "./components/QuizTutorialModal.jsx";

function QuizTutorialPage() {
  const { skillId } = useParams();
  const navigate = useNavigate();
  function handleClose() {
    navigate("/skillmap");
  }

  function handleQuizStarted(attemptId) {
    navigate(`/quiz/attempts/${encodeURIComponent(attemptId)}`, {
      replace: true,
    });
  }
  return (
    <QuizTutorialModal
      key={skillId}
      skillId={skillId}
      onClose={handleClose}
      onStarted={handleQuizStarted}
    />
  );
}

export default QuizTutorialPage;
