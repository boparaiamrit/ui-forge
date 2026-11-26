import * as React from 'react';
import NodeEditor from 'node-editor';
import 'node-editor/css';
import { Badge } from '../l1-atoms/Badge';

export type RichTextProfile = 'rich' | 'document' | 'email' | 'landing';

export interface RichTextEditorProps {
  id?: string;
  value: string;
  profile?: RichTextProfile;
  placeholder?: string;
  dark?: boolean;
  dir?: 'auto' | 'ltr' | 'rtl';
  heightPx?: number;
  onChange: (html: string) => void;
}

export function RichTextEditor({
  id,
  value,
  profile = 'email',
  placeholder = 'Compose rich HTML content...',
  dark = false,
  dir = 'auto',
  heightPx = 240,
  onChange,
}: RichTextEditorProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const editorRef = React.useRef<NodeEditor | null>(null);
  const lastHtmlRef = React.useRef<string>(value);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  React.useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    host.innerHTML = '';

    const instance = new NodeEditor(host, {
      profile,
      theme: dark ? 'dark' : 'light',
      direction: dir,
      placeholderText: placeholder,
      heightMin: heightPx,
      charCounterCount: true,
      toolbarPreset: 'minimal',
    });

    instance.html.set(lastHtmlRef.current);
    instance.events.on('contentChanged', () => {
      const next = instance.html.get();
      if (next !== lastHtmlRef.current) {
        lastHtmlRef.current = next;
        onChangeRef.current(next);
      }
    });
    editorRef.current = instance;

    return () => {
      editorRef.current = null;
      try {
        instance.destroy();
      } catch {
        // ignore teardown errors
      }
    };
  }, [profile, placeholder, heightPx]);

  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.setTheme(dark ? 'dark' : 'light');
  }, [dark]);

  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed) return;
    ed.setDirection(dir);
  }, [dir]);

  React.useEffect(() => {
    const ed = editorRef.current;
    if (!ed || value === lastHtmlRef.current) return;
    lastHtmlRef.current = value;
    ed.html.set(value);
  }, [value]);

  return (
    <div
      id={id}
      data-node-editor-profile={profile}
      className="min-w-0 max-w-full overflow-hidden rounded-lg border border-border bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-muted/40 px-3 py-1.5 text-[11px]">
        <span className="font-medium text-muted-foreground">NodeEditor WYSIWYG</span>
        <Badge tone="primary">OWASP: {profile}</Badge>
      </div>
      <div ref={hostRef} className="min-w-0 max-w-full" style={{ minHeight: `clamp(180px, 32dvh, ${heightPx}px)` }} />
    </div>
  );
}
