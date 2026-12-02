export const GLOW_FADEOUT_MS = 1500;

export type GlowState = 'idle' | 'active' | 'fading';

export interface FocusGlowTrackerOptions<T> {
  fadeOutMs?: number;
  onStateChange?: (target: T, state: GlowState) => void;
}

export interface FocusGlowTracker<T> {
  activate: (target: T) => void;
  deactivate: (target: T) => void;
  forget: (target: T) => void;
  clearAll: () => void;
  getActive: () => T | null;
  getState: (target: T) => GlowState;
}

/**
 * Pure state machine ensuring at most one target holds an active gradient border
 * at any time, and any previously active target transitions through `'fading'`
 * for `fadeOutMs` (1500ms) before returning to `'idle'`.
 */
export function createFocusGlowTracker<T>(
  options: FocusGlowTrackerOptions<T> = {}
): FocusGlowTracker<T> {
  const fadeOutMs = options.fadeOutMs ?? GLOW_FADEOUT_MS;
  const onStateChange = options.onStateChange;

  let activeTarget: T | null = null;
  const states = new Map<T, GlowState>();
  const timers = new Map<T, ReturnType<typeof setTimeout>>();

  const clearTimer = (target: T) => {
    const timer = timers.get(target);
    if (timer !== undefined) {
      clearTimeout(timer);
      timers.delete(target);
    }
  };

  const setState = (target: T, state: GlowState) => {
    if (state === 'idle') {
      states.delete(target);
    } else {
      states.set(target, state);
    }
    onStateChange?.(target, state);
  };

  const startFade = (target: T) => {
    clearTimer(target);
    setState(target, 'fading');
    const timer = setTimeout(() => {
      timers.delete(target);
      if (states.get(target) === 'fading') {
        setState(target, 'idle');
      }
    }, fadeOutMs);
    timers.set(target, timer);
  };

  const activate = (target: T) => {
    clearTimer(target);
    const prev = activeTarget;
    if (prev !== null && prev !== target) {
      startFade(prev);
    }
    activeTarget = target;
    if (states.get(target) !== 'active') {
      setState(target, 'active');
    }
  };

  const deactivate = (target: T) => {
    if (activeTarget === target) {
      activeTarget = null;
      startFade(target);
      return;
    }
    if (states.get(target) === 'active') {
      startFade(target);
    }
  };

  const forget = (target: T) => {
    clearTimer(target);
    if (activeTarget === target) {
      activeTarget = null;
    }
    states.delete(target);
  };

  const clearAll = () => {
    for (const timer of timers.values()) {
      clearTimeout(timer);
    }
    timers.clear();
    const keys = [...states.keys()];
    activeTarget = null;
    states.clear();
    for (const target of keys) {
      onStateChange?.(target, 'idle');
    }
  };

  return {
    activate,
    deactivate,
    forget,
    clearAll,
    getActive: () => activeTarget,
    getState: (target: T) => states.get(target) ?? 'idle',
  };
}

interface FxController {
  destroy: () => void;
  pause?: () => void;
  resume?: () => void;
}

interface FxRuntime {
  config?: { maxLive?: number };
  load: (id: string) => Promise<unknown>;
  mount: (
    el: HTMLElement,
    effect: string,
    opts?: { palette?: unknown; params?: Record<string, unknown>; seed?: number }
  ) => Promise<FxController>;
  readPalette: (el: HTMLElement) => unknown;
  get: (el: HTMLElement) => FxController | null;
}

const GLOW_SELECTOR = '[data-glow="edge-glow"]';
const INPUT_SELECTOR = 'input, textarea, select';
const MIN_GL_BUDGET = 12;
const initializedDocs = new WeakSet<Document>();

function markGlowHost(el: HTMLElement): void {
  el.dataset.focusGlow = '1';
}

function findGlowHost(node: EventTarget | Element | null): HTMLElement | null {
  if (!node || typeof (node as Element).closest !== 'function') {
    return null;
  }
  const host = (node as Element).closest(GLOW_SELECTOR);
  return host instanceof HTMLElement ? host : null;
}

function parseGlowParams(raw: string | undefined): Record<string, unknown> {
  if (!raw) {
    return { radius: 20, idle: 0.25 };
  }
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : { radius: 20, idle: 0.25 };
  } catch {
    return { radius: 20, idle: 0.25 };
  }
}

/**
 * Attaches focus-only WebGL `edge-glow` behavior (`1.5s` fade-out on blur/leave)
 * to all current and future `[data-glow="edge-glow"]` elements in the document.
 */
export function initFocusGlow(root: ParentNode = document): () => void {
  const doc = root instanceof Document ? root : root.ownerDocument ?? document;
  if (initializedDocs.has(doc)) {
    return () => {};
  }
  initializedDocs.add(doc);

  const win = doc.defaultView as (Window & { __tpGlMax?: number }) | null;
  const ensureGlBudget = (fx?: FxRuntime | null) => {
    if (win) {
      win.__tpGlMax = Math.max(win.__tpGlMax ?? 0, MIN_GL_BUDGET);
    }
    if (fx?.config) {
      fx.config.maxLive = Math.max(fx.config.maxLive ?? 0, MIN_GL_BUDGET);
    }
  };
  ensureGlBudget();

  let fxPromise: Promise<FxRuntime | null> | null = null;
  let fxInstance: FxRuntime | null = null;
  const mounting = new WeakSet<HTMLElement>();

  const loadFx = (): Promise<FxRuntime | null> => {
    if (!fxPromise) {
      const fxUrl = new URL('assets/effects/fx.js', doc.baseURI).href;
      fxPromise = import(/* @vite-ignore */ fxUrl)
        .then((mod) => {
          const runtime = (mod.default ?? mod) as FxRuntime;
          fxInstance = runtime;
          ensureGlBudget(runtime);
          void runtime.load('edge-glow').catch(() => {});
          return runtime;
        })
        .catch(() => null);
    }
    return fxPromise;
  };

  void loadFx();

  const tracker = createFocusGlowTracker<HTMLElement>({
    fadeOutMs: GLOW_FADEOUT_MS,
    onStateChange: (el, state) => {
      if (state === 'idle') {
        delete el.dataset.glowState;
        delete el.dataset.fxFallback;
        // Pause instead of destroying so re-hovering resumes in < 1ms without recompiling shaders
        fxInstance?.get(el)?.pause?.();
      } else if (state === 'fading') {
        el.dataset.glowState = 'fading';
      } else {
        el.dataset.glowState = 'active';
        const existing = fxInstance?.get(el);
        if (existing && !el.dataset.fxFallback) {
          existing.resume?.();
        } else {
          void mountOriginalEdgeGlow(el, false);
        }
      }
    },
  });

  const mountOriginalEdgeGlow = async (el: HTMLElement, startPaused: boolean): Promise<void> => {
    const fx = await loadFx();
    if (!fx || !el.isConnected) return;
    ensureGlBudget(fx);
    const currentState = tracker.getState(el);
    if (!startPaused && currentState === 'idle') {
      fx.get(el)?.pause?.();
      return;
    }
    if (el.dataset.fxFallback) {
      delete el.dataset.fxFallback;
      el.style.removeProperty('background');
      fx.get(el)?.destroy();
    }
    const existing = fx.get(el);
    if (existing) {
      if (tracker.getState(el) === 'idle') {
        existing.pause?.();
      } else {
        existing.resume?.();
      }
      return;
    }
    if (mounting.has(el)) {
      return;
    }
    mounting.add(el);
    try {
      const controller = await fx.mount(el, el.dataset.glow || 'edge-glow', {
        palette: fx.readPalette(el),
        params: parseGlowParams(el.dataset.glowParams),
        seed: 2,
      });
      if (!el.isConnected) {
        controller.destroy();
      } else if (tracker.getState(el) === 'idle') {
        controller.pause?.();
      } else {
        controller.resume?.();
      }
    } catch (e) {
      console.warn('focusGlow: mount', e);
    } finally {
      mounting.delete(el);
    }
  };

  let prewarmObserver: IntersectionObserver | null = null;
  if (typeof IntersectionObserver !== 'undefined') {
    prewarmObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          if (el instanceof HTMLElement) {
            prewarmObserver?.unobserve(el);
            void mountOriginalEdgeGlow(el, true);
          }
        }
      },
      { rootMargin: '220px 0px' }
    );
  }

  const registerHost = (el: HTMLElement) => {
    markGlowHost(el);
    prewarmObserver?.observe(el);
  };

  const scan = (node: ParentNode) => {
    if (node instanceof HTMLElement && node.matches(GLOW_SELECTOR)) {
      registerHost(node);
    }
    node.querySelectorAll(GLOW_SELECTOR).forEach((el) => {
      if (el instanceof HTMLElement) {
        registerHost(el);
      }
    });
  };

  scan(root);

  let hoveredEl: HTMLElement | null = null;
  let focusedEl: HTMLElement | null = null;
  let focusOutTimer: ReturnType<typeof setTimeout> | null = null;

  const cancelFocusOutTimer = () => {
    if (focusOutTimer !== null) {
      clearTimeout(focusOutTimer);
      focusOutTimer = null;
    }
  };

  const onFocusIn = (e: FocusEvent) => {
    cancelFocusOutTimer();
    const el = findGlowHost(e.target);
    if (el) {
      markGlowHost(el);
      focusedEl = el;
      tracker.activate(el);
    } else if (focusedEl) {
      const prev = focusedEl;
      focusedEl = null;
      if (hoveredEl !== prev) {
        tracker.deactivate(prev);
      }
    }
  };

  const onFocusOut = () => {
    cancelFocusOutTimer();
    focusOutTimer = setTimeout(() => {
      focusOutTimer = null;
      const nowFocused = findGlowHost(doc.activeElement);
      if (focusedEl && focusedEl !== nowFocused) {
        const prev = focusedEl;
        focusedEl = nowFocused;
        if (hoveredEl !== prev) {
          tracker.deactivate(prev);
        }
      } else {
        focusedEl = nowFocused;
      }
      if (nowFocused) {
        markGlowHost(nowFocused);
        tracker.activate(nowFocused);
      }
    }, 0);
  };

  const onPointerOver = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = findGlowHost(e.target);
    if (el === hoveredEl) return;

    const prevHover = hoveredEl;
    hoveredEl = el;

    if (prevHover && prevHover !== el && focusedEl !== prevHover) {
      tracker.deactivate(prevHover);
    }

    if (!el) return;
    markGlowHost(el);

    if (focusedEl && focusedEl !== el) {
      const active = doc.activeElement;
      if (active instanceof HTMLElement && active.matches(INPUT_SELECTOR)) {
        return;
      }
      if (active instanceof HTMLElement && focusedEl.contains(active)) {
        active.blur();
      }
      focusedEl = null;
    }
    tracker.activate(el);
  };

  const onPointerOut = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse' || !hoveredEl) return;
    const related = e.relatedTarget;
    if (related instanceof Node && hoveredEl.contains(related)) {
      return;
    }
    const leaving = hoveredEl;
    hoveredEl = null;
    if (!leaving.contains(doc.activeElement)) {
      tracker.deactivate(leaving);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    const active = doc.activeElement;
    if (active instanceof HTMLElement && findGlowHost(active)) {
      active.blur();
    }
  };

  const handleRemovedNode = (node: Node) => {
    if (!(node instanceof Element)) return;
    const cleanupEl = (el: HTMLElement) => {
      if (hoveredEl === el) hoveredEl = null;
      if (focusedEl === el) focusedEl = null;
      tracker.forget(el);
      fxInstance?.get(el)?.destroy?.();
    };
    if (node instanceof HTMLElement && node.matches(GLOW_SELECTOR)) {
      cleanupEl(node);
    }
    node.querySelectorAll(GLOW_SELECTOR).forEach((el) => {
      if (el instanceof HTMLElement) {
        cleanupEl(el);
      }
    });
  };

  let observer: MutationObserver | null = null;
  if (typeof MutationObserver !== 'undefined' && doc.body) {
    observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((n) => {
          if (n instanceof Element) {
            scan(n);
          }
        });
        m.removedNodes.forEach(handleRemovedNode);
      }
    });
    observer.observe(doc.body, { childList: true, subtree: true });
  }

  doc.addEventListener('focusin', onFocusIn);
  doc.addEventListener('focusout', onFocusOut);
  doc.addEventListener('pointerover', onPointerOver);
  doc.addEventListener('pointerout', onPointerOut);
  doc.addEventListener('keydown', onKeyDown);

  return () => {
    cancelFocusOutTimer();
    prewarmObserver?.disconnect();
    observer?.disconnect();
    doc.removeEventListener('focusin', onFocusIn);
    doc.removeEventListener('focusout', onFocusOut);
    doc.removeEventListener('pointerover', onPointerOver);
    doc.removeEventListener('pointerout', onPointerOut);
    doc.removeEventListener('keydown', onKeyDown);
    tracker.clearAll();
    doc.querySelectorAll(GLOW_SELECTOR).forEach((el) => {
      if (el instanceof HTMLElement) {
        fxInstance?.get(el)?.destroy?.();
      }
    });
    initializedDocs.delete(doc);
  };
}
