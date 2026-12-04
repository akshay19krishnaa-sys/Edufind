import React from "react";

function formatTime(isoOrDate) {
  try {
    const date = isoOrDate ? new Date(isoOrDate) : new Date();
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch {
    return "";
  }
}

/**
 * Renders lightweight inline bold (**text**) safely without dangerouslySetInnerHTML.
 */
function renderInlineFormatting(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderFormattedText(content) {
  const lines = String(content || "").split(/\r?\n/);
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`list-${blocks.length}`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  lines.forEach((rawLine) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      return;
    }
    if (/^[-*•]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*•]\s+/, ""));
    } else {
      flushList();
      blocks.push(<p key={`p-${blocks.length}`}>{renderInlineFormatting(trimmed)}</p>);
    }
  });

  flushList();
  return blocks.length > 0 ? blocks : <p>{content}</p>;
}

function AIChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`edufind-chat-msg ${isUser ? "edufind-chat-msg--user" : "edufind-chat-msg--ai"}`}>
      <div className="edufind-chat-bubble">
        {isUser ? <p>{message.content}</p> : renderFormattedText(message.content)}
      </div>
      <span className="edufind-chat-time">
        {isUser ? "You" : "EduFind AI"} • {formatTime(message.timestamp)}
      </span>
    </div>
  );
}

export default AIChatMessage;
