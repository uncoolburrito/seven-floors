/** v2 runtime flags and timing constants (HANDOFF-v2 §5.4, §5.6). */

export const V2_TIMINGS = {
  tokenHopMs: 400,
  gossipHopMs: 350,
  seasonHandMs: 600,
  seasonHeldMs: 350,
  cascadeStartMs: 600,
  cascadeMinMs: 60,
  cameraMs: 600,
  crankBetAtMs: 4000,
  crankDoneAtMs: 10000,
  holdDefaultMs: 1200,
} as const;

export interface V2Flags {
  beat: string | null;
  debug: boolean;
  mute: boolean;
  reduceMotion: boolean;
  fast: boolean;
}

export function getV2Flags(): V2Flags {
  if (typeof window === 'undefined') {
    return { beat: null, debug: false, mute: false, reduceMotion: false, fast: false };
  }
  const params = new URLSearchParams(window.location.search);
  const mqReduce =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    beat: params.get('beat'),
    debug: params.has('debug'),
    mute: params.has('mute'),
    reduceMotion: params.has('reduce-motion') || mqReduce,
    fast: params.has('fast'),
  };
}

export function v2ReducedMotion(): boolean {
  return getV2Flags().reduceMotion;
}

export function v2ScaleMs(ms: number): number {
  return getV2Flags().fast ? Math.max(8, Math.round(ms / 10)) : ms;
}

export function v2Wait(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException('Beat aborted', 'AbortError'));
  }
  const duration = v2ScaleMs(ms);
  return new Promise((resolve, reject) => {
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, duration);
    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DOMException('Beat aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export function v2Tween(
  durationMs: number,
  onUpdate: (easedT: number, rawT: number) => void,
  opts: { ease?: (t: number) => number; signal?: AbortSignal } = {},
): Promise<void> {
  if (opts.signal?.aborted) {
    return Promise.reject(new DOMException('Beat aborted', 'AbortError'));
  }
  const ease = opts.ease ?? ((t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2));
  if (v2ReducedMotion() || durationMs <= 0) {
    onUpdate(1, 1);
    return Promise.resolve();
  }
  const duration = v2ScaleMs(durationMs);
  return new Promise((resolve, reject) => {
    const start = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      if (opts.signal?.aborted) {
        reject(new DOMException('Beat aborted', 'AbortError'));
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
      reject(new DOMException('Beat aborted', 'AbortError'));
    };
    opts.signal?.addEventListener('abort', onAbort, { once: true });
    rafId = requestAnimationFrame(step);
  });
}
