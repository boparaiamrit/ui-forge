<script setup lang="ts">
import { ref } from 'vue';
import { streamAiChat, type WidgetSpec } from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import ChatThread, { type ChatMessageItem } from '../l3-compounds/ChatThread.vue';

export type AiChatSpec = Extract<WidgetSpec, { type: 'ai-chat' }>;

const props = defineProps<{
  spec: AiChatSpec;
  workspaceId: string;
}>();

const messages = ref<ChatMessageItem[]>([
  {
    id: 'welcome',
    role: 'assistant',
    content:
      '### UI Forge AI Assistant\n\nReady to inspect **risk scores**, **ESA reports**, and **phishing readiness** using live SSE streaming and zero-dependency Markdown AST rendering.',
  },
]);
const streaming = ref(false);

async function handleSend(prompt: string) {
  const userId = `u-${Date.now()}`;
  const botId = `a-${Date.now() + 1}`;
  messages.value = [
    ...messages.value,
    { id: userId, role: 'user', content: prompt },
    { id: botId, role: 'assistant', content: '', tools: [] },
  ];
  streaming.value = true;
  try {
    await streamAiChat({
      endpoint: props.spec.streamEndpoint,
      prompt,
      workspaceId: props.workspaceId,
      callbacks: {
        onTool: (tool) => {
          messages.value = messages.value.map((m) =>
            m.id === botId ? { ...m, tools: [...(m.tools ? m.tools : []), tool] } : m,
          );
        },
        onToken: (chunk) => {
          messages.value = messages.value.map((m) =>
            m.id === botId ? { ...m, content: m.content + chunk } : m,
          );
        },
      },
    });
  } finally {
    streaming.value = false;
  }
}
</script>

<template>
  <CardSurface elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <Badge :tone="streaming ? 'warn' : 'good'">
        {{ streaming ? 'Streaming SSE...' : 'Live SSE + Safe Markdown AST' }}
      </Badge>
    </div>

    <ChatThread
      :messages="messages"
      :streaming="streaming"
      :quick-prompts="spec.quickPrompts"
      @send="handleSend"
    />
  </CardSurface>
</template>
