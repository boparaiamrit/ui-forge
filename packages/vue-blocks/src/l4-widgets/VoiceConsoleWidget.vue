<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { useQuery } from '@tanstack/vue-query';
import {
  buildQueryKey,
  executeQuery,
  formatCallDuration,
  type WidgetSpec,
} from '@ui-forge/contracts';
import Badge from '../l1-atoms/Badge.vue';
import Button from '../l1-atoms/Button.vue';
import CardSurface from '../l1-atoms/CardSurface.vue';
import Icon from '../l1-atoms/Icon.vue';
import Skeleton from '../l1-atoms/Skeleton.vue';
import AudioWaveform from '../l2-molecules/AudioWaveform.vue';
import Combobox from '../l2-molecules/Combobox.vue';
import ErrorCard from '../l2-molecules/ErrorCard.vue';

export type VoiceConsoleSpec = Extract<WidgetSpec, { type: 'voice-console' }>;

interface VoiceScenario {
  id: string;
  label: string;
  voice: string;
  difficulty: string;
  transcript: { speaker: string; time: string; text: string }[];
}

const props = defineProps<{
  spec: VoiceConsoleSpec;
  workspaceId: string;
}>();

const scenarioId = ref('vish-mfa');
const status = ref<'idle' | 'live' | 'ended'>('idle');
const muted = ref(false);
const seconds = ref(0);
const phase = ref(0);
let timer: ReturnType<typeof setInterval> | null = null;

watch(status, (s) => {
  if (timer) { clearInterval(timer); timer = null; }
  if (s === 'live') {
    timer = setInterval(() => {
      phase.value += 1;
      seconds.value += 1;
    }, 500);
  }
});
onBeforeUnmount(() => { if (timer) clearInterval(timer); });

const query = useQuery({
  queryKey: computed(() => buildQueryKey(props.spec.dataSource.queryKey, props.workspaceId)),
  staleTime: props.spec.dataSource.staleTimeMs,
  queryFn: ({ signal }) =>
    executeQuery<{ scenarios: VoiceScenario[] }>({
      endpoint: props.spec.dataSource.endpoint,
      workspaceId: props.workspaceId,
      signal,
    }),
});

const activeScenario = computed(() => {
  const list = query.data.value ? query.data.value.scenarios : [];
  return list.find((s) => s.id === scenarioId.value) ?? list[0] ?? null;
});

const scenarioOptions = computed(() =>
  (query.data.value ? query.data.value.scenarios : []).map((s) => ({
    value: s.id,
    label: s.label,
    badge: s.difficulty,
    description: s.voice,
  })),
);

const visibleTurns = computed(() => {
  if (!activeScenario.value) return [];
  return status.value === 'idle' ? activeScenario.value.transcript.slice(0, 1) : activeScenario.value.transcript;
});

function startDrill() {
  status.value = 'live';
  muted.value = false;
  seconds.value = 0;
}
</script>

<template>
  <Skeleton v-if="query.isPending.value" variant="voice-console" />
  <ErrorCard
    v-else-if="query.isError.value"
    :title="spec.title ?? 'Voice console error'"
    :message="query.error.value?.message ?? 'Failed to load scenarios'"
    :widget-id="spec.id"
    @retry="query.refetch()"
  />
  <CardSurface v-else-if="activeScenario" elevated class-name="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 v-if="spec.title" class="text-sm font-semibold text-foreground">{{ spec.title }}</h3>
        <p v-if="spec.subtitle" class="text-xs text-muted-foreground">{{ spec.subtitle }}</p>
      </div>
      <div class="flex items-center gap-2">
        <Badge :tone="status === 'live' ? 'good' : status === 'ended' ? 'neutral' : 'primary'">
          {{ status === 'live' ? `LIVE · ${formatCallDuration(seconds)}` : status === 'ended' ? 'Call Ended' : 'Ready (WebRTC / Sim)' }}
        </Badge>
        <Badge tone="warn">{{ activeScenario.difficulty }}</Badge>
      </div>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div class="space-y-3 lg:col-span-5">
        <Combobox
          aria-label="Voice Scenario"
          :clearable="false"
          :value="activeScenario.id"
          :options="scenarioOptions"
          @change="scenarioId = $event; status = 'idle'; seconds = 0"
        />
        <AudioWaveform :active="status === 'live'" :muted="muted" :phase="phase" />
        <div class="flex flex-wrap items-center gap-2">
          <Button v-if="status !== 'live'" hierarchy="primary" @click="startDrill">
            <Icon name="phone" :size="14" />
            Start Voice Drill
          </Button>
          <template v-else>
            <Button hierarchy="secondary" @click="muted = !muted">
              <Icon :name="muted ? 'mic-off' : 'mic'" :size="14" />
              {{ muted ? 'Unmute Mic' : 'Mute Mic' }}
            </Button>
            <Button hierarchy="destructive" @click="status = 'ended'">
              <Icon name="phone-off" :size="14" />
              End Call
            </Button>
          </template>
        </div>
      </div>

      <div class="space-y-2 rounded-lg border border-border bg-surface-muted/25 p-3 lg:col-span-7">
        <div class="flex items-center justify-between text-xs font-semibold text-foreground">
          <span>Live Vishing Transcript &amp; Red-Flag Detector</span>
          <span class="text-[11px] font-normal text-muted-foreground">{{ activeScenario.voice }}</span>
        </div>
        <div class="space-y-2">
          <div
            v-for="(turn, idx) in visibleTurns"
            :key="idx"
            :data-voice-turn="idx"
            :class="`rounded-md border p-2.5 text-xs ${
              turn.speaker === 'Coaching Flag'
                ? 'border-destructive/40 bg-destructive/10 text-foreground'
                : 'border-border bg-surface text-foreground'
            }`"
          >
            <div class="mb-1 flex items-center justify-between gap-2">
              <Badge :tone="turn.speaker === 'Coaching Flag' ? 'danger' : turn.speaker === 'Target' ? 'good' : 'primary'">
                {{ turn.speaker }}
              </Badge>
              <span class="font-mono text-[10px] text-muted-foreground">{{ turn.time }}</span>
            </div>
            <p class="text-muted-foreground">{{ turn.text }}</p>
          </div>
        </div>
      </div>
    </div>
  </CardSurface>
</template>
