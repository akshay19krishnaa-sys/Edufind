import { useEffect, useRef } from "react";
import AIChatMessage from "./AIChatMessage";
import AIChatInput from "./AIChatInput";
import AISuggestedQuestions from "./AISuggestedQuestions";

function AIChatWindow({
  messages,
  inputValue,
  onInputChange,
  onSend,
  onQuickSelect,
  onMinimize,
  onClose,
  onClear,
  loading,
  error,
  onDismissError,
  isStudentAuthenticated,
}) {
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  return (
    <section className="edufind-chat-window" aria-label="EduFind AI Assistant">
      <header className="edufind-chat-header">
        <div className="edufind-chat-header-info">
          <div className="edufind-chat-avatar" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z" />
            </svg>
          </div>
          <div>
            <h2 className="edufind-chat-title">EduFind AI Assistant</h2>
            <span className="edufind-chat-subtitle">
              <span className="edufind-chat-status-dot" />
              Institutes, Courses &amp; Admissions
            </span>
          </div>
        </div>

        <div className="edufind-chat-header-actions">
          <button
            type="button"
            className="edufind-chat-icon-btn"
            onClick={onClear}
            title="Clear conversation"
            aria-label="Clear conversation"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
            </svg>
          </button>
          <button
            type="button"
            className="edufind-chat-icon-btn"
            onClick={onMinimize}
            title="Minimize chat"
            aria-label="Minimize chat"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
          <button
            type="button"
            className="edufind-chat-icon-btn"
            onClick={onClose}
            title="Close chat"
            aria-label="Close chat"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </header>

      <div className="edufind-chat-messages" role="log" aria-live="polite">
        {messages.map((msg) => (
          <AIChatMessage key={msg.id} message={msg} />
        ))}

        {loading && (
          <div className="edufind-chat-typing" aria-label="EduFind AI is typing">
            <span />
            <span />
            <span />
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {error && (
        <div className="edufind-chat-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="edufind-chat-error-dismiss"
            onClick={onDismissError}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {messages.length <= 2 && (
        <AISuggestedQuestions
          isStudentAuthenticated={isStudentAuthenticated}
          onSelect={onQuickSelect}
          disabled={loading}
        />
      )}

      <AIChatInput
        value={inputValue}
        onChange={onInputChange}
        onSend={onSend}
        disabled={loading}
      />
    </section>
  );
}

export default AIChatWindow;
