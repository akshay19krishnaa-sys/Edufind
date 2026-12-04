function AISuggestedQuestions({ isStudentAuthenticated, onSelect, disabled }) {
  const suggestions = [
    "Which institutes offer MERN Stack courses?",
    "Compare available web development courses & fees",
    "How do I apply and enroll in a course?",
    isStudentAuthenticated
      ? "What is my application status?"
      : "Find verified institutes near Kochi",
  ];

  return (
    <div className="edufind-chat-suggestions" aria-label="Suggested questions">
      {suggestions.map((question) => (
        <button
          key={question}
          type="button"
          className="edufind-chat-chip"
          onClick={() => onSelect(question)}
          disabled={disabled}
        >
          {question}
        </button>
      ))}
    </div>
  );
}

export default AISuggestedQuestions;
