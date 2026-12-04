import { useState, useCallback } from "react";
import { useAuth } from "../../context/AuthContext";
import AIChatWindow from "./AIChatWindow";
import "./AIChatWidget.css";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

function createWelcomeMessage() {
  return {
    id: "welcome-msg",
    role: "assistant",
    content:
      "Hi! I'm **EduFind AI**. Ask me about verified institutes, published courses, exact fees, admissions, or your application status (in English or Malayalam).",
    timestamp: new Date().toISOString(),
  };
}

function AIChatWidget() {
  const { token, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(() => [createWelcomeMessage()]);
  const [inputValue, setInputValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const sendMessage = useCallback(
    async (textOverride) => {
      const text = (typeof textOverride === "string" ? textOverride : inputValue).trim();
      if (!text || loading) return;

      const userMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
      };

      const historyPayload = messages
        .filter((m) => m.id !== "welcome-msg")
        .slice(-10)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      setMessages((prev) => [...prev, userMessage]);
      if (typeof textOverride !== "string") {
        setInputValue("");
      }
      setError("");
      setLoading(true);

      try {
        const headers = {
          "Content-Type": "application/json",
        };
        if (isAuthenticated && token) {
          headers.Authorization = `Bearer ${token}`;
        }

        const res = await fetch(`${API_BASE}/api/chat`, {
          method: "POST",
          headers,
          body: JSON.stringify({
            message: text,
            history: historyPayload,
          }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          throw new Error(data.message || "Unable to get a response from EduFind AI.");
        }

        const aiMessage = {
          id: `ai-${Date.now()}`,
          role: "assistant",
          content: data.reply || "I couldn't generate a response. Please try again.",
          timestamp: data.timestamp || new Date().toISOString(),
        };

        setMessages((prev) => [...prev, aiMessage]);
      } catch (err) {
        setError(err.message || "Network error while contacting EduFind AI.");
      } finally {
        setLoading(false);
      }
    },
    [inputValue, loading, messages, isAuthenticated, token]
  );

  const handleClear = () => {
    setMessages([createWelcomeMessage()]);
    setError("");
  };

  return (
    <div className="edufind-chat-root">
      {isOpen ? (
        <AIChatWindow
          messages={messages}
          inputValue={inputValue}
          onInputChange={setInputValue}
          onSend={() => sendMessage()}
          onQuickSelect={(q) => sendMessage(q)}
          onMinimize={() => setIsOpen(false)}
          onClose={() => setIsOpen(false)}
          onClear={handleClear}
          loading={loading}
          error={error}
          onDismissError={() => setError("")}
          isStudentAuthenticated={isAuthenticated}
        />
      ) : (
        <button
          type="button"
          className="edufind-chat-launcher"
          onClick={() => setIsOpen(true)}
          aria-label="Open EduFind AI Assistant"
        >
          <span className="edufind-chat-launcher-badge" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3l1.912 5.813a2 2 0 0 0 1.275 1.275L21 12l-5.813 1.912a2 2 0 0 0-1.275 1.275L12 21l-1.912-5.813a2 2 0 0 0-1.275-1.275L3 12l5.813-1.912a2 2 0 0 0 1.275-1.275L12 3z" />
            </svg>
          </span>
          <span className="edufind-chat-launcher-label">Ask EduFind AI</span>
        </button>
      )}
    </div>
  );
}

export default AIChatWidget;
