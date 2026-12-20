import { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import QuizTutorialModal from "./components/QuizTutorialModal.jsx";
import { getSkillNode } from "../../services/skillCatalog.js";

function QuizTutorialPage() {
  const { skillId } = useParams();
  const navigate = useNavigate();
  const { state } = useLocation();
  const returnToAttemptId = state?.returnToAttemptId;
  const [nodeResult, setNodeResult] = useState({ skillId: null, node: null, loadState: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    getSkillNode(skillId, { signal: controller.signal })
      .then((skill) => {
        if (controller.signal.aborted) return;
        setNodeResult({ skillId, node: skill, loadState: skill ? "ready" : "missing" });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setNodeResult({ skillId, node: null, loadState: error.message || "error" });
      });
    return () => controller.abort();
  }, [skillId]);

  const isCurrentSkill = nodeResult.skillId === skillId;
  const node = isCurrentSkill ? nodeResult.node : null;
  const loadState = isCurrentSkill ? nodeResult.loadState : "loading";

  function handleClose() {
    navigate(returnToAttemptId ? `/quiz/attempts/${encodeURIComponent(returnToAttemptId)}` : "/skillmap");
  }

  function handleQuizStarted(attemptId) {
    navigate(`/quiz/attempts/${encodeURIComponent(attemptId)}`, {
      replace: true,
    });
  }
  if (loadState === "loading") {
    return <section className="quiz-tutorial-modal"><div className="quiz-tutorial-content" role="status">正在載入技能節點…</div></section>;
  }
  if (loadState !== "ready" || !node) {
    return <section className="quiz-tutorial-modal"><div className="quiz-tutorial-content" role="alert"><h2>無法開啟技能節點</h2><p>{loadState === "missing" ? "技能目錄中找不到此節點。" : loadState}</p><button type="button" onClick={handleClose}>返回技能樹</button></div></section>;
  }
  return (
    <QuizTutorialModal
      key={skillId}
      skillId={skillId}
      node={node}
      onClose={handleClose}
      onStarted={handleQuizStarted}
      reviewOnly={Boolean(returnToAttemptId)}
    />
  );
}

export default QuizTutorialPage;
