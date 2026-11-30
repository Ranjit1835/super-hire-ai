import { motion } from "framer-motion";
import { stripEmoji } from "../../lib/noEmoji";
import { Bot, User, AlertCircle } from "lucide-react";
import type { StudioMessage, ResumeChange } from "../../types/studio.types";

interface MessageBubbleProps {
  message: StudioMessage;
  isLatest?: boolean;
}

export function MessageBubble({ message, isLatest }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  // Strip JSON blocks from assistant messages for display
  const displayContent = isUser
    ? message.content
    : stripEmoji(message.content.replace(/```json[\s\S]*?```/g, "")).trim(); // older replies may contain emojis

  const changes = message.changes_applied as ResumeChange[] | null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""} ${isSystem ? "justify-center" : ""}`}
    >
      {/* Avatar */}
      {!isSystem && (
        <div
          className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
            isUser
              ? "bg-gradient-to-br from-primary to-primary"
              : "bg-gradient-to-br from-muted to-muted ring-1 ring-border"
          }`}
        >
          {isUser ? <User className="w-4 h-4 text-foreground" /> : <Bot className="w-4 h-4 text-foreground" />}
        </div>
      )}

      {/* Bubble */}
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? "bg-gradient-to-br from-primary to-primary text-primary-foreground"
            : isSystem
            ? "bg-warning/10 border border-warning/20 text-warning text-xs px-3 py-2 flex items-center gap-2"
            : "bg-card border border-border text-foreground"
        }`}
      >
        {isSystem && <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />}

        {/* Render markdown-lite content */}
        <div className="whitespace-pre-wrap break-words">
          {displayContent.split("\n").map((line, i) => {
            // Bold
            const formatted = line.replace(
              /\*\*(.*?)\*\*/g,
              '<strong class="font-semibold text-foreground">$1</strong>'
            );
            return (
              <p
                key={i}
                className={i > 0 ? "mt-1.5" : ""}
                dangerouslySetInnerHTML={{ __html: formatted }}
              />
            );
          })}
        </div>

        {/* Change notification */}
        {changes && changes.length > 0 && !isUser && (
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-primary font-medium mb-1.5">
              Changes applied ({changes.length}):
            </p>
            {changes.slice(0, 3).map((c, i) => (
              <div key={i} className="text-xs text-muted-foreground mb-1 pl-2 border-l-2 border-primary/30">
                <span className="text-muted-foreground">{c.path}:</span>{" "}
                <span className="line-through text-destructive/60">{c.old?.slice(0, 40)}...</span>{" "}
                <span className="text-success/80">→ {c.new?.slice(0, 40)}...</span>
              </div>
            ))}
            {changes.length > 3 && (
              <p className="text-xs text-muted-foreground pl-2">+{changes.length - 3} more changes</p>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
}
