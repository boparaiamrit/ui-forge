import * as React from 'react';
import type { WidgetSpec } from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { CardSurface } from '../l1-atoms/CardSurface';
import type { RichTextProfile } from '../l2-molecules/RichTextEditor';
import { HtmlStudioCanvas } from '../l3-compounds/HtmlStudioCanvas';

export type CustomSlotSpec = Extract<WidgetSpec, { type: 'custom-slot' }>;

export interface CustomSlotWidgetProps {
  spec: CustomSlotSpec;
  workspaceId: string;
}

const DEFAULT_STUDIO_HTML =
  '<h2>Action Required: Verify Your Corporate MFA Device</h2><p>Hello <strong>{{first_name}}</strong>, an unrecognised sign-in was attempted on your account. Click below to review.</p><p><a href="https://example.invalid/verify">Review Sign-In Activity</a></p>';

export function CustomSlotWidget({ spec, workspaceId }: CustomSlotWidgetProps) {
  const [html, setHtml] = React.useState(DEFAULT_STUDIO_HTML);
  const [profile, setProfile] = React.useState<RichTextProfile>('email');

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">{spec.title ?? 'Custom Studio Slot'}</h3>
          <p className="text-xs text-muted-foreground">
            Registered escape-hatch plugin ({spec.registryKey}) inside L4 WidgetBoundary · workspace {workspaceId}
          </p>
        </div>
        <Badge tone="primary">CustomSlot: {spec.registryKey}</Badge>
      </div>

      <HtmlStudioCanvas
        value={html}
        profile={profile}
        onChange={setHtml}
        onProfileChange={setProfile}
      />
    </CardSurface>
  );
}
