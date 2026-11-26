<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { COUNTRIES, formatPhoneE164, lookupCountry, splitPhoneE164 } from '@ui-forge/contracts';
import Flag from '../l1-atoms/Flag.vue';
import Icon from '../l1-atoms/Icon.vue';
import Input from '../l1-atoms/Input.vue';

const props = withDefaults(
  defineProps<{
    id?: string;
    value: string;
    placeholder?: string;
    disabled?: boolean;
  }>(),
  { placeholder: '50 123 4567', disabled: false },
);

const emit = defineEmits<{ change: [e164: string] }>();

const init = splitPhoneE164(props.value);
const countryCode = ref(init.countryCode);
const national = ref(init.national);
const open = ref(false);
const query = ref('');
const wrapRef = ref<HTMLDivElement | null>(null);

watch(() => props.value, (v) => {
  const next = splitPhoneE164(v);
  countryCode.value = next.countryCode;
  national.value = next.national;
});

function onDocClick(e: MouseEvent) {
  if (open.value && wrapRef.value && !wrapRef.value.contains(e.target as Node)) open.value = false;
}
function onKey(e: KeyboardEvent) { if (open.value && e.key === 'Escape') open.value = false; }
onMounted(() => { document.addEventListener('mousedown', onDocClick); document.addEventListener('keydown', onKey); });
onBeforeUnmount(() => { document.removeEventListener('mousedown', onDocClick); document.removeEventListener('keydown', onKey); });

const active = computed(() => lookupCountry(countryCode.value) ?? COUNTRIES[0]!);
const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return COUNTRIES;
  return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.dialCode.includes(q));
});

function pickCountry(code: string) {
  countryCode.value = code;
  emit('change', formatPhoneE164(code, national.value));
  open.value = false;
  query.value = '';
}
function updateNational(nextNat: string) {
  national.value = nextNat;
  emit('change', formatPhoneE164(countryCode.value, nextNat));
}
</script>

<template>
  <div ref="wrapRef" class="relative flex items-center gap-1.5" dir="ltr">
    <button
      type="button"
      :disabled="disabled"
      aria-label="Country dial code"
      :aria-expanded="open"
      class="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border border-border bg-surface px-2.5 text-xs font-medium text-foreground hover:bg-surface-muted/50 cursor-pointer disabled:opacity-50"
      @click="open = !open"
    >
      <Flag :code="active.code" size="xs" decorative />
      <span class="font-mono">{{ active.dialCode }}</span>
      <Icon name="chevron-down" :size="12" class-name="text-muted-foreground" />
    </button>

    <Input :id="id" :value="national" :placeholder="placeholder" :disabled="disabled" dir="ltr" @change="updateNational" />

    <div v-if="open" role="listbox" aria-label="Countries" class="absolute start-0 top-10 z-50 w-64 rounded-lg border border-border bg-surface p-2 shadow-xl space-y-1.5">
      <Input :value="query" placeholder="Search country or +code..." @change="query = $event" />
      <div class="max-h-48 overflow-y-auto space-y-0.5">
        <button
          v-for="c in filtered"
          :key="c.code"
          type="button"
          role="option"
          :aria-selected="c.code === active.code"
          class="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs hover:bg-surface-muted cursor-pointer"
          @click="pickCountry(c.code)"
        >
          <span class="inline-flex items-center gap-2 truncate">
            <Flag :code="c.code" size="xs" decorative />
            <span class="truncate font-medium text-foreground">{{ c.name }}</span>
          </span>
          <span class="font-mono text-muted-foreground">{{ c.dialCode }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
