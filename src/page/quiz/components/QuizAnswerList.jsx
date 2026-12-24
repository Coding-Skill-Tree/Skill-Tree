import QuizAnswerItem from "./QuizAnswerItem";
import { useState } from "react";

const OPTION_LABELS = ["A", "B", "C"];
function QuizAnswerList({ questions }) {
  const [expanded, setExpanded] = useState([]);
  const allExpanded = expanded.length === questions.length;
  return (
    <div className="quiz-answer-list">
      <div className="quiz-answer-list-heading">
        <h3>作答結果與解析</h3>
        <button type="button" onClick={() => setExpanded(allExpanded ? [] : questions.map(({ ordinal }) => ordinal))}>
          {allExpanded ? "全部收合" : "全部展開"}
        </button>
      </div>
      {questions.map((question) => {
        const userAnswer = OPTION_LABELS[question.answer.selectedChoices[0]];
        const correctAnswer = OPTION_LABELS[question.correctChoices[0]];

        const options = question.choices.map((choice, index) => ({
          id: OPTION_LABELS[index],
          text: choice,
          explanation: question.choiceExplanations[index],
        }));
        return (
          <QuizAnswerItem
            key={question.ordinal}
            questionNumber={question.ordinal}
            questionText={question.prompt}
            codeSnippet={question.codeSnippet}
            userAnswer={userAnswer}
            correctAnswer={correctAnswer}
            options={options}
            isCorrect={question.answer.isCorrect}
            explanation={question.explanation}
            isOpen={expanded.includes(question.ordinal)}
            onToggle={() => setExpanded((current) => current.includes(question.ordinal)
              ? current.filter((ordinal) => ordinal !== question.ordinal)
              : [...current, question.ordinal])}
          />
        );
      })}
    </div>
  );
}

export default QuizAnswerList;
