/** Query-string runtime flags, timing helpers, and Web Animations wrappers. */

export interface RuntimeFlags {
  slide: string | null;
  debug: boolean;
  mute: boolean;
  reduceMotion: boolean;
  fast: boolean;
}

export function getFlags(): RuntimeFlags {
  if (typeof window === 'undefined') {
    return { slide: null, debug: false, mute: false, reduceMotion: false, fast: false };
  }
  const params = new URLSearchParams(window.location.search);
  const mqReduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    slide: params.get('slide'),
    debug: params.has('debug'),
    mute: params.has('mute'),
    reduceMotion: params.has('reduce-motion') || mqReduce,
    fast: params.has('fast'),
  };
}

export function isReducedMotion(): boolean {
  return getFlags().reduceMotion;
}

export function scaleMs(ms: number): number {
  const f = getFlags();
  if (f.fast) return Math.max(8, Math.round(ms / 10));
  return ms;
}

export function wait(ms: number, signal?: AbortSignal): Promise<void> {
  const duration = scaleMs(ms);
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve();
      return;
    }
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, duration);
    const onAbort = () => {
      window.clearTimeout(id);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export const easeOutBack = (t: number): number => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

export const linear = (t: number): number => t;

export function tween(
  durationMs: number,
  onUpdate: (easedT: number, rawT: number) => void,
  opts: { ease?: (t: number) => number; signal?: AbortSignal } = {},
): Promise<void> {
  const flags = getFlags();
  const ease = opts.ease ?? easeOutCubic;
  if (flags.reduceMotion || durationMs <= 0) {
    onUpdate(1, 1);
    return Promise.resolve();
  }
  const duration = scaleMs(durationMs);
  return new Promise((resolve) => {
    const start = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      if (opts.signal?.aborted) {
        resolve();
        return;
      }
      const raw = Math.min(1, (now - start) / duration);
      onUpdate(ease(raw), raw);
      if (raw < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        resolve();
      }
    };
    const onAbort = () => {
      cancelAnimationFrame(rafId);
      resolve();
    };
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    rafId = requestAnimationFrame(step);
  });
}

export function tweenNumber(
  from: number,
  to: number,
  durationMs: number,
  onValue: (value: number) => void,
  signal?: AbortSignal,
): Promise<void> {
  return tween(
    durationMs,
    (t) => onValue(from + (to - from) * t),
    { ease: easeOutCubic, signal },
  );
}

export async function sequence(tasks: Array<() => Promise<unknown>>, signal?: AbortSignal): Promise<void> {
  for (const task of tasks) {
    if (signal?.aborted) return;
    await task();
  }
}

export function popElement(el: Element, durationMs = 220): void {
  if (isReducedMotion() || typeof el.animate !== 'function') return;
  el.animate(
    [
      { transform: 'scale(0.88)', opacity: 0.4 },
      { transform: 'scale(1.04)', opacity: 1, offset: 0.7 },
      { transform: 'scale(1)', opacity: 1 },
    ],
    { duration: scaleMs(durationMs), easing: 'ease-out', fill: 'none' },
  );
}
