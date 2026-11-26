<script setup lang="ts">
import { computed } from 'vue';
import { parseInlineMarkdown, parseMarkdown } from '@ui-forge/contracts';

const props = withDefaults(
  defineProps<{
    content: string;
    className?: string;
  }>(),
  { className: '' },
);

const blocks = computed(() => parseMarkdown(props.content));
</script>

<template>
  <div data-slot="markdown-view" :class="`space-y-2.5 text-xs leading-relaxed text-foreground ${className}`">
    <template v-for="(block, idx) in blocks" :key="idx">
      <h2 v-if="block.type === 'heading' && block.level === 1" class="text-base font-bold">
        <template v-for="(n, ni) in block.inlines" :key="ni">
          <strong v-if="n.type === 'strong'" class="font-semibold">{{ n.value }}</strong>
          <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
          <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px]">{{ n.value }}</code>
          <a v-else-if="n.type === 'link'" :href="n.href" :target="n.href.startsWith('http') ? '_blank' : undefined" :rel="n.href.startsWith('http') ? 'noopener noreferrer' : undefined" class="font-medium text-primary underline">{{ n.label }}</a>
          <span v-else>{{ n.value }}</span>
        </template>
      </h2>
      <h3 v-else-if="block.type === 'heading' && block.level === 2" class="text-sm font-semibold">
        <template v-for="(n, ni) in block.inlines" :key="ni">
          <strong v-if="n.type === 'strong'" class="font-semibold">{{ n.value }}</strong>
          <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
          <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px]">{{ n.value }}</code>
          <a v-else-if="n.type === 'link'" :href="n.href" class="font-medium text-primary underline">{{ n.label }}</a>
          <span v-else>{{ n.value }}</span>
        </template>
      </h3>
      <h4 v-else-if="block.type === 'heading'" class="text-xs font-semibold uppercase tracking-wide text-primary">
        <template v-for="(n, ni) in block.inlines" :key="ni">
          <strong v-if="n.type === 'strong'">{{ n.value }}</strong>
          <span v-else>{{ n.type === 'link' ? n.label : n.value }}</span>
        </template>
      </h4>
      <p v-else-if="block.type === 'paragraph'" class="text-muted-foreground">
        <template v-for="(n, ni) in block.inlines" :key="ni">
          <strong v-if="n.type === 'strong'" class="font-semibold text-foreground">{{ n.value }}</strong>
          <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
          <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px] text-foreground">{{ n.value }}</code>
          <a v-else-if="n.type === 'link'" :href="n.href" :target="n.href.startsWith('http') ? '_blank' : undefined" :rel="n.href.startsWith('http') ? 'noopener noreferrer' : undefined" class="font-medium text-primary underline underline-offset-2">{{ n.label }}</a>
          <span v-else>{{ n.value }}</span>
        </template>
      </p>
      <blockquote v-else-if="block.type === 'quote'" class="border-s-2 border-primary bg-primary/5 px-3 py-1.5 text-xs text-foreground rounded-e">
        <template v-for="(n, ni) in block.inlines" :key="ni">
          <strong v-if="n.type === 'strong'" class="font-semibold">{{ n.value }}</strong>
          <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
          <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px]">{{ n.value }}</code>
          <a v-else-if="n.type === 'link'" :href="n.href" class="font-medium text-primary underline underline-offset-2">{{ n.label }}</a>
          <span v-else>{{ n.value }}</span>
        </template>
      </blockquote>
      <pre v-else-if="block.type === 'code'" class="overflow-x-auto rounded-md border border-border bg-surface-muted p-2.5 font-mono text-[11px] text-foreground"><code>{{ block.value }}</code></pre>
      <component :is="block.ordered ? 'ol' : 'ul'" v-else-if="block.type === 'list'" :class="`${block.ordered ? 'list-decimal' : 'list-disc'} space-y-1 ps-5 text-muted-foreground`">
        <li v-for="(item, ii) in block.items" :key="ii">
          <template v-for="(n, ni) in item" :key="ni">
            <strong v-if="n.type === 'strong'" class="font-semibold text-foreground">{{ n.value }}</strong>
            <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
            <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px] text-foreground">{{ n.value }}</code>
            <a v-else-if="n.type === 'link'" :href="n.href" class="font-medium text-primary underline">{{ n.label }}</a>
            <span v-else>{{ n.value }}</span>
          </template>
        </li>
      </component>
      <div v-else-if="block.type === 'table'" class="overflow-x-auto rounded-md border border-border">
        <table class="w-full border-collapse text-xs">
          <thead class="bg-surface-muted/70 text-muted-foreground">
            <tr class="border-b border-border">
              <th v-for="(h, hi) in block.headers" :key="hi" class="px-2.5 py-1.5 text-start font-medium">{{ h }}</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-for="(row, ri) in block.rows" :key="ri">
              <td v-for="(cell, ci) in row" :key="ci" class="px-2.5 py-1.5 text-foreground">
                <template v-for="(n, ni) in parseInlineMarkdown(cell)" :key="ni">
                  <strong v-if="n.type === 'strong'" class="font-semibold text-foreground">{{ n.value }}</strong>
                  <em v-else-if="n.type === 'em'" class="italic">{{ n.value }}</em>
                  <code v-else-if="n.type === 'code'" class="rounded bg-surface-muted px-1 py-0.5 font-mono text-[11px] text-foreground">{{ n.value }}</code>
                  <a v-else-if="n.type === 'link'" :href="n.href" class="font-medium text-primary underline">{{ n.label }}</a>
                  <span v-else>{{ n.value }}</span>
                </template>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <hr v-else class="border-border" />
    </template>
  </div>
</template>
