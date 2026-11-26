import * as React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  dirForLocale,
  emitToast,
  executeMutation,
  hasPermission,
  type LocaleCode,
  type RoleProfile,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { type RichTextProfile } from '../l2-molecules/RichTextEditor';
import { HtmlStudioCanvas } from '../l3-compounds/HtmlStudioCanvas';

export type EditorWidgetSpec = Extract<WidgetSpec, { type: 'editor' }>;

export interface EditorWidgetProps {
  spec: EditorWidgetSpec;
  workspaceId: string;
  role?: RoleProfile;
  dark?: boolean;
  locale?: LocaleCode;
  onSaved?: () => void;
}

export function EditorWidget({
  spec,
  workspaceId,
  role = 'admin',
  dark = false,
  locale = 'en',
  onSaved,
}: EditorWidgetProps) {
  const queryClient = useQueryClient();
  const [html, setHtml] = React.useState(spec.initialContent);
  const [profile, setProfile] = React.useState<RichTextProfile>(spec.defaultProfile);
  const [dirty, setDirty] = React.useState(false);

  const allowed = hasPermission(spec.permission, role);

  const mutation = useMutation({
    mutationFn: () =>
      executeMutation({
        endpoint: spec.mutation?.endpoint ?? '/v1/studio/lure',
        method: spec.mutation?.method ?? 'POST',
        workspaceId,
        payload: { html, profile },
      }),
    onSuccess: async (res) => {
      setDirty(false);
      const keys = spec.mutation ? spec.mutation.invalidateKeys : [];
      for (const key of keys) {
        await queryClient.invalidateQueries({ queryKey: key });
      }
      emitToast({ tone: 'good', title: 'Template saved', description: res.message });
      onSaved?.();
    },
    onError: (err) => {
      emitToast({ tone: 'danger', title: 'Save failed', description: err.message });
    },
  });

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5">
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={dirty ? 'warn' : 'good'}>{dirty ? 'Unsaved changes' : 'Synced'}</Badge>
          {spec.mutation ? (
            <Button
              size="sm"
              hierarchy="primary"
              disabled={!allowed}
              loading={mutation.isPending}
              onClick={() => mutation.mutate()}
            >
              {spec.submitLabel}
            </Button>
          ) : null}
        </div>
      </div>

      <HtmlStudioCanvas
        value={html}
        profile={profile}
        dark={dark}
        dir={dirForLocale(locale)}
        placeholder={spec.placeholder}
        allowSourceMode={spec.allowSourceMode}
        allowPreview={spec.allowPreview}
        allowProfileSwitch={spec.allowProfileSwitch}
        onChange={(next) => {
          setHtml(next);
          setDirty(true);
        }}
        onProfileChange={(nextProfile) => {
          setProfile(nextProfile);
          setDirty(true);
        }}
      />
    </CardSurface>
  );
}
