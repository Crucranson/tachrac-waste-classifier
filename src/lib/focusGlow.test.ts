import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createFocusGlowTracker, GLOW_FADEOUT_MS, type GlowState } from './focusGlow';

describe('focusGlow state tracker', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps all elements idle until focused', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const tracker = createFocusGlowTracker<typeof a>();

    expect(tracker.getActive()).toBeNull();
    expect(tracker.getState(a)).toBe('idle');
    expect(tracker.getState(b)).toBe('idle');
  });

  it('shows active state exclusively on the focused element and fades out in 1500ms on blur', () => {
    const a = { id: 'a' };
    const events: Array<[string, GlowState]> = [];
    const tracker = createFocusGlowTracker<typeof a>({
      onStateChange: (el, state) => events.push([el.id, state]),
    });

    tracker.activate(a);
    expect(tracker.getActive()).toBe(a);
    expect(tracker.getState(a)).toBe('active');

    tracker.deactivate(a);
    expect(tracker.getActive()).toBeNull();
    expect(tracker.getState(a)).toBe('fading');

    vi.advanceTimersByTime(GLOW_FADEOUT_MS - 1);
    expect(tracker.getState(a)).toBe('fading');

    vi.advanceTimersByTime(1);
    expect(tracker.getState(a)).toBe('idle');
    expect(events).toEqual([
      ['a', 'active'],
      ['a', 'fading'],
      ['a', 'idle'],
    ]);
  });

  it('cancels fade-out cleanly if the user re-focuses the element mid-fade', () => {
    const a = { id: 'a' };
    const tracker = createFocusGlowTracker<typeof a>();

    tracker.activate(a);
    tracker.deactivate(a);
    expect(tracker.getState(a)).toBe('fading');

    vi.advanceTimersByTime(700);
    expect(tracker.getState(a)).toBe('fading');

    tracker.activate(a);
    expect(tracker.getActive()).toBe(a);
    expect(tracker.getState(a)).toBe('active');

    vi.advanceTimersByTime(GLOW_FADEOUT_MS);
    expect(tracker.getState(a)).toBe('active');

    tracker.deactivate(a);
    expect(tracker.getState(a)).toBe('fading');
    vi.advanceTimersByTime(GLOW_FADEOUT_MS);
    expect(tracker.getState(a)).toBe('idle');
  });

  it('transitions previous element into 1500ms fade-out when focus moves to another element', () => {
    const a = { id: 'a' };
    const b = { id: 'b' };
    const tracker = createFocusGlowTracker<typeof a>();

    tracker.activate(a);
    expect(tracker.getActive()).toBe(a);
    expect(tracker.getState(a)).toBe('active');
    expect(tracker.getState(b)).toBe('idle');

    tracker.activate(b);
    expect(tracker.getActive()).toBe(b);
    expect(tracker.getState(b)).toBe('active');
    expect(tracker.getState(a)).toBe('fading');

    vi.advanceTimersByTime(750);
    expect(tracker.getState(a)).toBe('fading');
    expect(tracker.getState(b)).toBe('active');

    vi.advanceTimersByTime(750);
    expect(tracker.getState(a)).toBe('idle');
    expect(tracker.getState(b)).toBe('active');
  });
});
