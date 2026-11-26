import * as React from 'react';
import type { AiChatToolEvent } from '@ui-forge/contracts';
import { Avatar } from '../l1-atoms/Avatar';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Icon } from '../l1-atoms/Icon';
import { Input } from '../l1-atoms/Input';
import { MarkdownView } from '../l2-molecules/MarkdownView';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tools?: AiChatToolEvent[];
}

export interface ChatThreadProps {
  messages: readonly ChatMessageItem[];
  streaming?: boolean;
  quickPrompts?: readonly string[];
  onSend: (prompt: string) => void;
}

export function ChatThread({
  messages,
  streaming = false,
  quickPrompts = [],
  onSend,
}: ChatThreadProps) {
  const [draft, setDraft] = React.useState('');
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, streaming]);

  const submit = (text?: string) => {
    const clean = (text ?? draft).trim();
    if (!clean || streaming) return;
    onSend(clean);
    if (!text) setDraft('');
  };

  return (
    <div data-slot="chat-thread" className="flex flex-col gap-3">
      {quickPrompts.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {quickPrompts.map((qp) => (
            <button
              key={qp}
              type="button"
              disabled={streaming}
              onClick={() => submit(qp)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted/50 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary/60 hover:bg-primary/5 cursor-pointer disabled:opacity-50"
            >
              <Icon name="sparkles" size={12} className="text-primary" />
              {qp}
            </button>
          ))}
        </div>
      ) : null}

      <div ref={scrollRef} className="max-h-[480px] space-y-3 overflow-y-auto rounded-lg border border-border bg-surface-muted/20 p-3.5">
        {messages.map((msg) => (
          <div
            key={msg.id}
            data-chat-role={msg.role}
            className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            {msg.role === 'assistant' ? (
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
                <Icon name="bot" size={14} />
              </div>
            ) : (
              <Avatar name="Security Admin" size="sm" />
            )}

            <div
              className={`max-w-[82%] space-y-2 rounded-xl px-3.5 py-2.5 text-xs ${
                msg.role === 'user'
                  ? 'bg-primary text-primary-foreground'
                  : 'border border-border bg-surface text-foreground'
              }`}
            >
              {msg.tools && msg.tools.length > 0 ? (
                <div className="space-y-1">
                  {msg.tools.map((tl) => (
                    <div
                      key={tl.id}
                      data-chat-tool={tl.toolName}
                      className="flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-surface-muted/50 px-2 py-1 text-[11px]"
                    >
                      <Badge tone={tl.status === 'completed' ? 'good' : 'primary'}>{tl.toolName}</Badge>
                      <span className="text-muted-foreground">{tl.summary}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {msg.role === 'assistant' ? (
                <MarkdownView content={msg.content || (streaming ? '_Streaming response..._' : '')} />
              ) : (
                <span>{msg.content}</span>
              )}
            </div>
          </div>
        ))}
      </div>

      <form
        className="flex items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex-1">
          <Input
            id="ai-chat-input"
            value={draft}
            disabled={streaming}
            placeholder="Ask UI Forge AI about workspace risk, campaigns, or ESA reports..."
            onChange={setDraft}
          />
        </div>
        <Button type="submit" hierarchy="primary" disabled={!draft.trim() || streaming} loading={streaming}>
          <Icon name="send" size={14} />
          Send
        </Button>
      </form>
    </div>
  );
}
