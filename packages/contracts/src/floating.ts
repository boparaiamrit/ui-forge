/**
 * L0 — Zero-Dependency Viewport-Aware Floating Positioning Engine
 *
 * Replaces Floating UI / Popper positioning for Menus, Popovers, and DatePickers:
 * computes fixed viewport coordinates with automatic vertical flip, horizontal shift,
 * RTL alignment, and viewport-edge clamping so overlays never clip inside overflow
 * containers (tables, cards, modals, drawers) or fly off 390px mobile screens.
 */

export interface FloatingRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface FloatingSize {
  width: number;
  height: number;
}

export interface FloatingViewport {
  width: number;
  height: number;
}

export interface FloatingOptions {
  align?: 'start' | 'end';
  gap?: number;
  padding?: number;
  rtl?: boolean;
}

export interface FloatingPosition {
  top: number;
  left: number;
  placement: 'bottom' | 'top';
  maxHeight: number;
}

export function computeFloatingPosition(
  trigger: FloatingRect,
  panel: FloatingSize,
  viewport: FloatingViewport,
  opts: FloatingOptions = {},
): FloatingPosition {
  const gap = opts.gap ?? 6;
  const pad = opts.padding ?? 8;
  const align = opts.align ?? 'start';
  const rtl = opts.rtl ?? false;

  const spaceBelow = viewport.height - trigger.bottom - gap - pad;
  const spaceAbove = trigger.top - gap - pad;
  const flipTop = spaceBelow < panel.height && spaceAbove > spaceBelow;
  const placement: 'bottom' | 'top' = flipTop ? 'top' : 'bottom';

  const rawTop = flipTop ? trigger.top - panel.height - gap : trigger.bottom + gap;
  const maxTop = Math.max(pad, viewport.height - panel.height - pad);
  const top = Math.round(Math.max(pad, Math.min(maxTop, rawTop)));

  const effectiveEnd = rtl ? align === 'start' : align === 'end';
  const rawLeft = effectiveEnd ? trigger.right - panel.width : trigger.left;
  const maxLeft = Math.max(pad, viewport.width - panel.width - pad);
  const left = Math.round(Math.max(pad, Math.min(maxLeft, rawLeft)));

  const availableVertical = Math.max(140, flipTop ? spaceAbove : spaceBelow);
  const maxHeight = Math.round(Math.min(viewport.height - pad * 2, Math.max(availableVertical, 180)));

  return { top, left, placement, maxHeight };
}
