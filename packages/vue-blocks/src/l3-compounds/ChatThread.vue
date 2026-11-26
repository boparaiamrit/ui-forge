<script setup lang="ts">
import { nextTick, ref, watch } from 'vue';
import type { AiChatToolEvent } from '@ui-forge/contracts';
import Avatar from '../l1-atoms/Avatar.vue';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';
import MarkdownView from '../l2-molecules/MarkdownView.vue';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  tools?: AiChatToolEvent[];
}

const props = withDefaults(
  defineProps<{
    messages: readonly ChatMessageItem[];
    streaming?: boolean;
    quickPrompts?: readonly string[];
  }>(),
  { streaming: false, quickPrompts: () => [] },
);

const emit = defineEmits<{ send: [prompt: string] }>();
const draft = ref('');
const scrollRef = ref<HTMLDivElement | null>(null);

watch(
  () => [props.messages, props.streaming],
  async () => {
    await nextTick();
    if (scrollRef.value) scrollRef.value.scrollTop = scrollRef.value.scrollHeight;
  },
  { deep: true },
);

function submit(text?: string) {
  const clean = (text ?? draft.value).trim();
  if (!clean || props.streaming) return;
  emit('send', clean);
  if (!text) draft.value = '';
}
</script>

<template>
  <div data-slot="chat-thread" class="flex flex-col gap-3">
    <div v-if="quickPrompts.length > 0" class="flex flex-wrap items-center gap-1.5">
      <button
        v-for="qp in quickPrompts"
        :key="qp"
        type="button"
        :disabled="streaming"
        class="inline-flex items-center gap-1 rounded-full border border-border bg-surface-muted/50 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary/60 hover:bg-primary/5 cursor-pointer disabled:opacity-50"
        @click="submit(qp)"
      >
        <Icon name="sparkles" :size="12" class-name="text-primary" />
        {{ qp }}
      </button>
    </div>

    <div ref="scrollRef" class="max-h-[480px] space-y-3 overflow-y-auto rounded-lg border border-border bg-surface-muted/20 p-3.5">
      <div
        v-for="msg in messages"
        :key="msg.id"
        :data-chat-role="msg.role"
        :class="`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`"
      >
        <div v-if="msg.role === 'assistant'" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          <Icon name="bot" :size="14" />
        </div>
        <Avatar v-else name="Security Admin" size="sm" />

        <div
          :class="`max-w-[82%] space-y-2 rounded-xl px-3.5 py-2.5 text-xs ${
            msg.role === 'user'
              ? 'bg-primary text-primary-foreground'
              : 'border border-border bg-surface text-foreground'
          }`"
        >
          <div v-if="msg.tools && msg.tools.length > 0" class="space-y-1">
            <div
              v-for="tl in msg.tools"
              :key="tl.id"
              :data-chat-tool="tl.toolName"
              class="flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-surface-muted/50 px-2 py-1 text-[11px]"
            >
              <Badge :tone="tl.status === 'completed' ? 'good' : 'primary'">{{ tl.toolName }}</Badge>
              <span class="text-muted-foreground">{{ tl.summary }}</span>
            </div>
          </div>
          <MarkdownView v-if="msg.role === 'assistant'" :content="msg.content || (streaming ? '_Streaming response..._' : '')" />
          <span v-else>{{ msg.content }}</span>
        </div>
      </div>
    </div>

    <form class="flex items-center gap-2" @submit.prevent="submit()">
      <div class="flex-1">
        <Input
          id="ai-chat-input"
          :value="draft"
          :disabled="streaming"
          placeholder="Ask UI Forge AI about workspace risk, campaigns, or ESA reports..."
          @change="draft = $event"
        />
      </div>
      <Button type="submit" hierarchy="primary" :disabled="!draft.trim() || streaming" :loading="streaming">
        <Icon name="send" :size="14" />
        Send
      </Button>
    </form>
  </div>
</template>
