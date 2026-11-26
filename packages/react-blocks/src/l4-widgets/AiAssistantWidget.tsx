import * as React from 'react';
import { streamAiChat, type WidgetSpec } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import { ChatThread, type ChatMessageItem } from '../l3-compounds/ChatThread';

export type AiChatSpec = Extract<WidgetSpec, { type: 'ai-chat' }>;

export interface AiAssistantWidgetProps {
  spec: AiChatSpec;
  workspaceId: string;
}

export function AiAssistantWidget({ spec, workspaceId }: AiAssistantWidgetProps) {
  const [messages, setMessages] = React.useState<ChatMessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '### UI Forge AI Assistant\n\nReady to inspect **risk scores**, **ESA reports**, and **phishing readiness** using live SSE streaming and zero-dependency Markdown AST rendering.',
    },
  ]);
  const [streaming, setStreaming] = React.useState(false);

  const handleSend = async (prompt: string) => {
    const userId = `u-${Date.now()}`;
    const botId = `a-${Date.now() + 1}`;
    setMessages((prev) => [
      ...prev,
      { id: userId, role: 'user', content: prompt },
      { id: botId, role: 'assistant', content: '', tools: [] },
    ]);
    setStreaming(true);
    try {
      await streamAiChat({
        endpoint: spec.streamEndpoint,
        prompt,
        workspaceId,
        callbacks: {
          onTool: (tool) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, tools: [...(m.tools ? m.tools : []), tool] } : m)),
            );
          },
          onToken: (chunk) => {
            setMessages((prev) =>
              prev.map((m) => (m.id === botId ? { ...m, content: m.content + chunk } : m)),
            );
          },
        },
      });
    } finally {
      setStreaming(false);
    }
  };

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <Badge tone={streaming ? 'warn' : 'good'}>
          {streaming ? 'Streaming SSE...' : 'Live SSE + Safe Markdown AST'}
        </Badge>
      </div>

      <ChatThread
        messages={messages}
        streaming={streaming}
        quickPrompts={spec.quickPrompts}
        onSend={(p) => void handleSend(p)}
      />
    </CardSurface>
  );
}
