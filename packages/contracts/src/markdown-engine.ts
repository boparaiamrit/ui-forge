/**
 * L0 — Zero-Dependency Safe GFM Markdown AST Parser
 *
 * Replaces `react-markdown` + `remark-gfm` (35 files in UI Forge apps/web) with a strict
 * AST parser that never emits raw HTML (blocks javascript:/data: XSS links structurally).
 */

export type MdInlineNode =
  | { type: 'text'; value: string }
  | { type: 'strong'; value: string }
  | { type: 'em'; value: string }
  | { type: 'code'; value: string }
  | { type: 'link'; label: string; href: string };

export type MdBlockNode =
  | { type: 'heading'; level: 1 | 2 | 3; inlines: MdInlineNode[] }
  | { type: 'paragraph'; inlines: MdInlineNode[] }
  | { type: 'list'; ordered: boolean; items: MdInlineNode[][] }
  | { type: 'code'; lang: string; value: string }
  | { type: 'quote'; inlines: MdInlineNode[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'hr' };

export function sanitizeMarkdownUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed;
  }
  return null;
}

export function parseInlineMarkdown(text: string): MdInlineNode[] {
  const out: MdInlineNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;

  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) out.push({ type: 'text', value: text.slice(last, m.index) });
    const token = m[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      out.push({ type: 'strong', value: token.slice(2, -2) });
    } else if (token.startsWith('`') && token.endsWith('`')) {
      out.push({ type: 'code', value: token.slice(1, -1) });
    } else if (token.startsWith('*') && token.endsWith('*')) {
      out.push({ type: 'em', value: token.slice(1, -1) });
    } else if (token.startsWith('[')) {
      const split = token.indexOf('](');
      const label = token.slice(1, split);
      const href = sanitizeMarkdownUrl(token.slice(split + 2, -1));
      if (href) out.push({ type: 'link', label, href });
      else out.push({ type: 'text', value: label });
    }
    last = m.index + token.length;
  }
  if (last < text.length) out.push({ type: 'text', value: text.slice(last) });
  return out;
}

function splitTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());
}

export function parseMarkdown(source: string): MdBlockNode[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: MdBlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i]!.trim().startsWith('```')) {
        buf.push(lines[i]!);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'code', lang, value: buf.join('\n') });
      continue;
    }

    if (/^---+$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += 1;
      continue;
    }

    const hMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (hMatch) {
      blocks.push({
        type: 'heading',
        level: hMatch[1]!.length as 1 | 2 | 3,
        inlines: parseInlineMarkdown(hMatch[2]!),
      });
      i += 1;
      continue;
    }

    if (trimmed.startsWith('> ')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i]!.trim().startsWith('> ')) {
        buf.push(lines[i]!.trim().slice(2));
        i += 1;
      }
      blocks.push({ type: 'quote', inlines: parseInlineMarkdown(buf.join(' ')) });
      continue;
    }

    // GFM Table
    if (trimmed.includes('|') && i + 1 < lines.length && /^\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1]!.trim())) {
      const headers = splitTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i]!.trim().includes('|')) {
        rows.push(splitTableRow(lines[i]!));
        i += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+\.\s+/.test(trimmed)) {
      const ordered = /^\d+\.\s+/.test(trimmed);
      const items: MdInlineNode[][] = [];
      while (i < lines.length) {
        const cur = lines[i]!.trim();
        const m = ordered ? /^\d+\.\s+(.+)$/.exec(cur) : /^[-*]\s+(.+)$/.exec(cur);
        if (!m) break;
        items.push(parseInlineMarkdown(m[1]!));
        i += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const para: string[] = [];
    while (
      i < lines.length &&
      lines[i]!.trim() !== '' &&
      !/^(#{1,3}\s+|```|> |[-*]\s+|\d+\.\s+|---+$)/.test(lines[i]!.trim())
    ) {
      para.push(lines[i]!.trim());
      i += 1;
    }
    blocks.push({ type: 'paragraph', inlines: parseInlineMarkdown(para.join(' ')) });
  }

  return blocks;
}
