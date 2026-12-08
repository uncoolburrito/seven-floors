/** Synthesised soothing sketchbook sound effects with ZzFX (all <= 250ms, warm & mellow). */
import { ZZFX, zzfx } from 'zzfx';
import { store } from './store';

export type SfxName =
  | 'tap'
  | 'pop'
  | 'plink'
  | 'thud'
  | 'coin'
  | 'whoosh'
  | 'tick'
  | 'sad'
  | 'yay'
  | 'stamp'
  | 'crumble'
  | 'ding';

ZZFX.volume = 0.16;

// Warm mid/low-register sine & soft noise presets (all kept <= 480Hz base so cascades stay mellow).
// [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo]
const PRESETS: Record<SfxName, Array<number | undefined>> = {
  tap:     [0.55, 0.03, 210, 0.012, 0.015, 0.05, 0, 1,   , ,   , , ,    , , , , 0.5, 0.02],
  pop:     [0.6,  0.04, 185, 0.012, 0.02,  0.07, 0, 1, 10, ,   , , ,    , , , , 0.6, 0.03],
  plink:   [0.55, 0.02, 330, 0.014, 0.03,  0.11, 0, 1,   , , 66, 0.04, , , , , , 0.6, 0.04],
  thud:    [0.75, 0.03,  95, 0.015, 0.04,  0.10, 0, 1, -4, ,   , , , 0.06, , , , 0.6, 0.04],
  coin:    [0.55, 0.02, 392, 0.014, 0.03,  0.12, 0, 1,   , , 98, 0.04, , , , , , 0.6, 0.04],
  whoosh:  [0.35, 0.05, 130, 0.035, 0.05,  0.11, 3, 1, -3, ,   , , , 0.25, , , , 0.4, 0.04],
  tick:    [0.45, 0.02, 260, 0.010, 0.012, 0.04, 0, 1,   , ,   , , ,    , , , , 0.5, 0.02],
  sad:     [0.55, 0.02, 220, 0.018, 0.05,  0.14, 0, 1, -4, ,   , , ,    , , , , 0.5, 0.05],
  yay:     [0.6,  0.02, 330, 0.015, 0.04,  0.14, 0, 1,  2, , 99, 0.05, , , , , , 0.65, 0.04],
  stamp:   [0.7,  0.03, 115, 0.012, 0.03,  0.09, 0, 1, -6, ,   , , , 0.08, , , , 0.6, 0.03],
  crumble: [0.45, 0.06, 120, 0.018, 0.05,  0.12, 3, 1, -4, ,   , , , 0.35, , , , 0.45, 0.04],
  ding:    [0.6,  0.01, 440, 0.015, 0.04,  0.15, 0, 1,   , , 110, 0.05, , , , , , 0.65, 0.05],
};

class SoundEngine {
  private unlocked = false;
  private suppressed = false;

  unlock(): void {
    this.unlocked = true;
  }

  setSuppressed(silent: boolean): void {
    this.suppressed = silent;
  }

  play(name: SfxName, pitchFactor = 1): void {
    if (!this.unlocked || this.suppressed || !store.isSoundEnabled()) return;
    try {
      const base = PRESETS[name].slice();
      const safePitch = Math.max(0.75, Math.min(1.25, pitchFactor));
      if (safePitch !== 1 && typeof base[2] === 'number') {
        base[2] = base[2] * safePitch;
      }
      zzfx(...base);
    } catch {
      // Ignore Web Audio errors in headless environments without audio device.
    }
  }
}

export const sfx = new SoundEngine();

if (typeof window !== 'undefined') {
  const unlock = () => sfx.unlock();
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('keydown', unlock, { passive: true });
}
