import * as React from 'react';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { HtmlPreviewFrame } from '../l1-atoms/HtmlPreviewFrame';
import { Icon } from '../l1-atoms/Icon';
import { Textarea } from '../l1-atoms/Textarea';
import { RadioGroupField } from '../l2-molecules/RadioGroupField';
import { RichTextEditor, type RichTextProfile } from '../l2-molecules/RichTextEditor';

export interface HtmlStudioCanvasProps {
  value: string;
  profile: RichTextProfile;
  dark?: boolean;
  dir?: 'auto' | 'ltr' | 'rtl';
  placeholder?: string;
  allowSourceMode?: boolean;
  allowPreview?: boolean;
  allowProfileSwitch?: boolean;
  onChange: (html: string) => void;
  onProfileChange?: (profile: RichTextProfile) => void;
}

const PROFILE_OPTIONS = [
  { value: 'email', label: 'Email' },
  { value: 'rich', label: 'Rich' },
  { value: 'document', label: 'Document' },
  { value: 'landing', label: 'Landing' },
];

export function HtmlStudioCanvas({
  value,
  profile,
  dark = false,
  dir = 'auto',
  placeholder,
  allowSourceMode = true,
  allowPreview = true,
  allowProfileSwitch = true,
  onChange,
  onProfileChange,
}: HtmlStudioCanvasProps) {
  const [mode, setMode] = React.useState<'split' | 'visual' | 'source'>(allowPreview ? 'split' : 'visual');

  return (
    <div className="space-y-3" data-studio-canvas="true">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/40 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            hierarchy={mode === 'visual' ? 'primary' : 'secondary'}
            onClick={() => setMode('visual')}
          >
            <Icon name="eye" size={14} /> Visual
          </Button>
          {allowPreview ? (
            <Button
              size="sm"
              hierarchy={mode === 'split' ? 'primary' : 'secondary'}
              onClick={() => setMode('split')}
            >
              <Icon name="columns" size={14} /> Split Preview
            </Button>
          ) : null}
          {allowSourceMode ? (
            <Button
              size="sm"
              hierarchy={mode === 'source' ? 'primary' : 'secondary'}
              onClick={() => setMode('source')}
            >
              <Icon name="code" size={14} /> HTML Source
            </Button>
          ) : null}
          <Badge tone="neutral">{value.length} chars</Badge>
        </div>

        {allowProfileSwitch && onProfileChange ? (
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="text-[11px] font-medium text-muted-foreground">Security Profile:</span>
            <RadioGroupField
              name="studio-owasp-profile"
              orientation="horizontal"
              value={profile}
              options={PROFILE_OPTIONS}
              onChange={(next) => onProfileChange(next as RichTextProfile)}
            />
          </div>
        ) : null}
      </div>

      <div className={`grid grid-cols-1 gap-4 min-w-0 ${mode === 'split' ? 'lg:grid-cols-2' : ''}`}>
        {mode === 'source' ? (
          <Textarea
            id="studio-html-source"
            value={value}
            rows={14}
            mono
            ariaLabel="HTML Source Editor"
            onChange={onChange}
          />
        ) : (
          <RichTextEditor
            id="studio-node-editor"
            value={value}
            profile={profile}
            dark={dark}
            dir={dir}
            placeholder={placeholder}
            heightPx={280}
            onChange={onChange}
          />
        )}

        {allowPreview && (mode === 'split' || mode === 'source') ? (
          <HtmlPreviewFrame html={value} title="Live Sandboxed Preview" heightPx={320} />
        ) : null}
      </div>
    </div>
  );
}
