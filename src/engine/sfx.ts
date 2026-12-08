/** Synthesised sketchbook sound effects with ZzFX (all <= 250ms, quiet). */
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

ZZFX.volume = 0.25;

// [volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide, deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay, sustainVolume, decay, tremolo]
const PRESETS: Record<SfxName, Array<number | undefined>> = {
  tap:     [0.8, 0.05, 320, 0.005, 0.02, 0.04, 0, 1, , , , , , , , , , 0.6, 0.02],
  pop:     [0.9, 0.05, 220, 0.005, 0.03, 0.07, 0, 1, 18, , , , , , , , , 0.8, 0.03],
  plink:   [0.8, 0.02, 660, 0.005, 0.04, 0.09, 0, 1, , , 120, 0.03, , , , , , 0.7, 0.03],
  thud:    [1.0, 0.05, 110, 0.01,  0.05, 0.11, 2, 1.5, -8, , , , , 0.2, , , , 0.7, 0.04],
  coin:    [0.8, 0.02, 988, 0.005, 0.04, 0.12, 0, 1, , , 330, 0.04, , , , , , 0.8, 0.04],
  whoosh:  [0.6, 0.1,  180, 0.02,  0.06, 0.10, 3, 1, -6, , , , , 0.5, , , , 0.5, 0.04],
  tick:    [0.7, 0.02, 440, 0.003, 0.015, 0.03, 1, 1, , , , , , , , , , 0.6, 0.01],
  sad:     [0.8, 0.02, 260, 0.01,  0.07, 0.14, 2, 1.2, -5, , , , , , , , , 0.6, 0.05],
  yay:     [0.8, 0.02, 523, 0.01,  0.05, 0.14, 0, 1, 4, , 196, 0.05, , , , , , 0.8, 0.04],
  stamp:   [1.0, 0.04, 150, 0.005, 0.04, 0.10, 2, 1.5, -12, , , , , 0.3, , , , 0.7, 0.03],
  crumble: [0.8, 0.1,  140, 0.01,  0.08, 0.13, 3, 1, -9, , , , , 0.8, , 0.2, , 0.5, 0.05],
  ding:    [0.9, 0.01, 880, 0.005, 0.06, 0.16, 0, 1, , , 440, 0.04, , , , , , 0.8, 0.05],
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
      if (pitchFactor !== 1 && typeof base[2] === 'number') {
        base[2] = base[2] * pitchFactor;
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
