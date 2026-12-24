import { CheckCircle, XmarkCircle, NavArrowDown } from "iconoir-react";

function QuizAnswerItem({
  questionNumber,
  questionText,
  codeSnippet,
  userAnswer,
  correctAnswer,
  isCorrect,
  explanation,
  options,
  isOpen,
  onToggle,
}) {
  return (
    <div className={`quiz-answer-item ${isOpen ? "is-open" : ""}`}>
      <button
        type="button"
        className="quiz-answer-header"
        onClick={onToggle}
        aria-expanded={isOpen}
      >
        {isCorrect ? (
          <CheckCircle className="quiz-answer-correct-icon" />
        ) : (
          <XmarkCircle className="quiz-answer-incorrect-icon" />
        )}
        <span>第{questionNumber}題</span>
        <span>{questionText}</span>
        <NavArrowDown className="quiz-answer-chevron" />
      </button>

      {isOpen && (
        <div className="quiz-answer-detail">
          {codeSnippet?.trim() && (
            <pre className="quiz-answer-code-snippet" aria-label="題目程式碼範例">
              <code>{codeSnippet}</code>
            </pre>
          )}
          <p className="quiz-answer-question-explanation">
            整題解析：{explanation}
          </p>
          {options.map((option) => (
            <div key={option.id} className={`quiz-answer-option ${option.id === correctAnswer ? "is-correct" : option.id === userAnswer ? "is-selected-wrong" : ""}`}>
              <div className="quiz-answer-option-header">
                <span>
                  {option.id}. {option.text}
                </span>

                {option.id === correctAnswer ? (
                  <span className="quiz-option-correct">正確選項</span>
                ) : (
                  <span className="quiz-option-incorrect">錯誤選項</span>
                )}
              </div>

              {option.id === userAnswer && <span className="quiz-option-selected">你的答案</span>}

              <p className="quiz-answer-option-explanation">
                解析：{option.explanation}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QuizAnswerItem;
