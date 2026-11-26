import * as React from 'react';
import { Icon } from '../l1-atoms/Icon';
import { Badge } from '../l1-atoms/Badge';
import { Input } from '../l1-atoms/Input';

export interface TagInputProps {
  values: readonly string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
}

export function TagInput({
  values,
  onChange,
  placeholder = 'Type tag and press Enter...',
  disabled = false,
  id,
}: TagInputProps) {
  const [draft, setDraft] = React.useState('');

  const addDraft = () => {
    const clean = draft.trim().replace(/,+$/, '');
    if (!clean) return;
    if (!values.includes(clean)) onChange([...values, clean]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {values.map((tag) => (
          <Badge key={tag} tone="primary" size="md" className="gap-1">
            <span>{tag}</span>
            <button
              type="button"
              disabled={disabled}
              aria-label={`Remove ${tag}`}
              onClick={() => onChange(values.filter((v) => v !== tag))}
              className="rounded hover:bg-primary/20 cursor-pointer"
            >
              <Icon name="x" size={12} />
            </button>
          </Badge>
        ))}
      </div>
      <div
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addDraft();
          }
        }}
      >
        <Input
          id={id}
          value={draft}
          disabled={disabled}
          placeholder={placeholder}
          onChange={setDraft}
          onBlur={addDraft}
        />
      </div>
    </div>
  );
}
