import QuizAnswerItem from "./QuizAnswerItem";

const OPTION_LABELS = ["A", "B", "C"];
function QuizAnswerList({ questions }) {
  return (
    <div className="quiz-answer-list">
      <h3>各題作答結果</h3>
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
          />
        );
      })}
    </div>
  );
}

export default QuizAnswerList;
