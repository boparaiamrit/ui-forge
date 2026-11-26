import * as React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  buildQueryKey,
  executeQuery,
  formatCallDuration,
  type WidgetSpec,
} from '@ui-forge/contracts';
import { Badge } from '../l1-atoms/Badge';
import { Button } from '../l1-atoms/Button';
import { CardSurface } from '../l1-atoms/CardSurface';
import { Icon } from '../l1-atoms/Icon';
import { Skeleton } from '../l1-atoms/Skeleton';
import { AudioWaveform } from '../l2-molecules/AudioWaveform';
import { Combobox } from '../l2-molecules/Combobox';
import { ErrorCard } from '../l2-molecules/ErrorCard';

export type VoiceConsoleSpec = Extract<WidgetSpec, { type: 'voice-console' }>;

interface VoiceScenario {
  id: string;
  label: string;
  voice: string;
  difficulty: string;
  transcript: { speaker: string; time: string; text: string }[];
}

export interface VoiceConsoleWidgetProps {
  spec: VoiceConsoleSpec;
  workspaceId: string;
}

export function VoiceConsoleWidget({ spec, workspaceId }: VoiceConsoleWidgetProps) {
  const [scenarioId, setScenarioId] = React.useState('vish-mfa');
  const [status, setStatus] = React.useState<'idle' | 'live' | 'ended'>('idle');
  const [muted, setMuted] = React.useState(false);
  const [seconds, setSeconds] = React.useState(0);
  const [phase, setPhase] = React.useState(0);

  const query = useQuery({
    queryKey: buildQueryKey(spec.dataSource.queryKey, workspaceId),
    staleTime: spec.dataSource.staleTimeMs,
    queryFn: ({ signal }) =>
      executeQuery<{ scenarios: VoiceScenario[] }>({
        endpoint: spec.dataSource.endpoint,
        workspaceId,
        signal,
      }),
  });

  React.useEffect(() => {
    if (status !== 'live') return;
    const t = setInterval(() => {
      setPhase((p) => p + 1);
      setSeconds((s) => s + 1);
    }, 500);
    return () => clearInterval(t);
  }, [status]);

  if (query.isPending) return <Skeleton variant="voice-console" />;
  if (query.isError) {
    return (
      <ErrorCard
        title={spec.title ?? 'Voice console error'}
        message={query.error.message}
        widgetId={spec.id}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const scenarios = query.data.scenarios;
  const activeScenario = scenarios.find((s) => s.id === scenarioId) ?? scenarios[0]!;
  const visibleTurns = status === 'idle' ? activeScenario.transcript.slice(0, 1) : activeScenario.transcript;

  return (
    <CardSurface elevated className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {spec.title ? <h3 className="text-sm font-semibold text-foreground">{spec.title}</h3> : null}
          {spec.subtitle ? <p className="text-xs text-muted-foreground">{spec.subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-2">
          <Badge tone={status === 'live' ? 'good' : status === 'ended' ? 'neutral' : 'primary'}>
            {status === 'live' ? `LIVE · ${formatCallDuration(seconds)}` : status === 'ended' ? 'Call Ended' : 'Ready (WebRTC / Sim)'}
          </Badge>
          <Badge tone="warn">{activeScenario.difficulty}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-5">
          <Combobox
            ariaLabel="Voice Scenario"
            clearable={false}
            value={activeScenario.id}
            options={scenarios.map((s) => ({ value: s.id, label: s.label, badge: s.difficulty, description: s.voice }))}
            onChange={(next) => {
              setScenarioId(next);
              setStatus('idle');
              setSeconds(0);
            }}
          />

          <AudioWaveform active={status === 'live'} muted={muted} phase={phase} />

          <div className="flex flex-wrap items-center gap-2">
            {status !== 'live' ? (
              <Button
                hierarchy="primary"
                onClick={() => {
                  setStatus('live');
                  setMuted(false);
                  setSeconds(0);
                }}
              >
                <Icon name="phone" size={14} />
                Start Voice Drill
              </Button>
            ) : (
              <>
                <Button hierarchy="secondary" onClick={() => setMuted((m) => !m)}>
                  <Icon name={muted ? 'mic-off' : 'mic'} size={14} />
                  {muted ? 'Unmute Mic' : 'Mute Mic'}
                </Button>
                <Button hierarchy="destructive" onClick={() => setStatus('ended')}>
                  <Icon name="phone-off" size={14} />
                  End Call
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="space-y-2 rounded-lg border border-border bg-surface-muted/25 p-3 lg:col-span-7">
          <div className="flex items-center justify-between text-xs font-semibold text-foreground">
            <span>Live Vishing Transcript &amp; Red-Flag Detector</span>
            <span className="text-[11px] font-normal text-muted-foreground">{activeScenario.voice}</span>
          </div>
          <div className="space-y-2">
            {visibleTurns.map((turn, idx) => (
              <div
                key={idx}
                data-voice-turn={idx}
                className={`rounded-md border p-2.5 text-xs ${
                  turn.speaker === 'Coaching Flag'
                    ? 'border-destructive/40 bg-destructive/10 text-foreground'
                    : 'border-border bg-surface text-foreground'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <Badge tone={turn.speaker === 'Coaching Flag' ? 'danger' : turn.speaker === 'Target' ? 'good' : 'primary'}>
                    {turn.speaker}
                  </Badge>
                  <span className="font-mono text-[10px] text-muted-foreground">{turn.time}</span>
                </div>
                <p className="text-muted-foreground">{turn.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CardSurface>
  );
}
