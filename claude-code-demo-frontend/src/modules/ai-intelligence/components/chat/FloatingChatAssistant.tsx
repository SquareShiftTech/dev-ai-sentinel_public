import { useState } from "react";
import { MessageSquare, X } from "lucide-react";
import { ChatPanel } from "./ChatPanel";
import type { ChatMessage } from "../../types/tiles";

interface FloatingChatAssistantProps {
  messages: ChatMessage[];
  sending: boolean;
  onSend: (message: string) => void;
}

export function FloatingChatAssistant({ messages, sending, onSend }: FloatingChatAssistantProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div
          className="w-[400px] h-[520px] rounded-2xl overflow-hidden shadow-lg border border-border bg-card animate-in fade-in slide-in-from-bottom-4 duration-200"
          style={{ boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4), 0 0 0 1px hsl(var(--border))" }}
        >
          <div className="flex items-center justify-between px-4 py-3 bg-primary text-primary-foreground">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-primary-foreground/15 flex items-center justify-center">
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-semibold">AI Analytics Assistant</p>
                <p className="text-[11px] opacity-75">Generate dashboard insights</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-8 h-8 rounded-lg hover:bg-primary-foreground/10 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="h-[calc(100%-60px)]">
            <ChatPanel messages={messages} sending={sending} onSend={onSend} />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-14 h-14 rounded-full bg-primary text-primary-foreground flex items-center justify-center transition-shadow hover:shadow-lg"
        style={{ boxShadow: "0 4px 14px hsl(var(--primary) / 0.4)" }}
      >
        {open ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>
    </div>
  );
}
