/**
 * L0 — Zero-Dependency Voice & Audio Waveform Geometry Engine
 *
 * Replaces `@livekit/components-react` UI controls (5 files in UI Forge apps/web) with pure
 * deterministic waveform geometry and call-timer helpers (transport adapter plugs into
 * livekit-client or local simulation cleanly).
 */

export function formatCallDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = String(Math.floor(safe / 60)).padStart(2, '0');
  const s = String(safe % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function computeWaveformBars(
  phase: number,
  active: boolean,
  muted: boolean,
  barCount = 28,
): number[] {
  return Array.from({ length: barCount }, (_, i) => {
    if (!active || muted) return 12;
    const wave =
      Math.sin((i * 0.45) + phase * 0.8) * 0.5 +
      Math.cos((i * 0.22) - phase * 0.5) * 0.3 +
      0.55;
    return Math.max(14, Math.min(96, Math.round(wave * 76)));
  });
}
