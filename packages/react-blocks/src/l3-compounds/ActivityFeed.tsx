import type { ActivityFeedItem } from '@ui-forge/contracts';
import { Avatar } from '../l1-atoms/Avatar';
import { Badge, type BadgeTone } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { Flag } from '../l1-atoms/Flag';
import { Icon } from '../l1-atoms/Icon';
import { UserText } from '../l1-atoms/UserText';
import { EmptyState } from '../l2-molecules/EmptyState';

export interface ActivityFeedProps {
  items: readonly ActivityFeedItem[];
  busyId?: string | null;
  emptyTitle?: string;
  onAcknowledge?: (item: ActivityFeedItem) => void;
}

function severityTone(sev: ActivityFeedItem['severity']): BadgeTone {
  if (sev === 'critical') return 'danger';
  if (sev === 'high') return 'warn';
  if (sev === 'medium') return 'primary';
  if (sev === 'low') return 'good';
  return 'neutral';
}

export function ActivityFeed({
  items,
  busyId = null,
  emptyTitle = 'No matching security activity',
  onAcknowledge,
}: ActivityFeedProps) {
  if (items.length === 0) {
    return (
      <div className="flex min-h-[240px] items-center justify-center p-4">
        <EmptyState title={emptyTitle} description="Adjust severity or protocol filters in the ribbon above." />
      </div>
    );
  }

  return (
    <div data-slot="activity-feed" className="min-h-[240px] divide-y divide-border rounded-lg border border-border bg-surface">
      {items.map((item) => (
        <article
          key={item.id}
          data-feed-row={item.id}
          className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-surface-muted/35"
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            <Avatar name={item.actor} size="sm" />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <UserText text={item.actor} className="text-xs font-semibold text-foreground" />
                {item.countryCode ? <Flag code={item.countryCode} size="xs" decorative /> : null}
                <Badge tone={severityTone(item.severity)}>{item.severity}</Badge>
                {item.protocol ? <Badge tone="neutral">{item.protocol}</Badge> : null}
              </div>
              <p className="text-xs font-medium text-foreground leading-snug">{item.summary}</p>
              {item.detail ? <p className="text-[11px] text-muted-foreground">{item.detail}</p> : null}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] tabular-nums text-muted-foreground">{item.timestamp}</span>
            {onAcknowledge ? (
              item.acknowledged ? (
                <Badge tone="good">
                  <Icon name="check" size={11} className="me-1" />
                  Acked
                </Badge>
              ) : (
                <Button
                  size="sm"
                  hierarchy="secondary"
                  loading={busyId === item.id}
                  onClick={() => onAcknowledge(item)}
                >
                  Acknowledge
                </Button>
              )
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
