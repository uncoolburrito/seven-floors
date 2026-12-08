/** Versioned localStorage state for progress, bets, free choices, and settings. */
import { getFlags } from './tween';

export const STORAGE_KEY = 'seven_floors_v1';
export const STORE_VERSION = 1;

export type ScoredBetId =
  | 'c1_work'
  | 'c1_crank'
  | 'c2_malthus'
  | 'c2_bomb'
  | 'c3_size'
  | 'c4_split'
  | 'c5_cheat'
  | 'c5_ring'
  | 'c6_take'
  | 'c7_ladder'
  | 'c7_stuck'
  | 'c8_slack';

export const SCORED_BET_ANSWERS: Record<ScoredBetId, string> = {
  c1_work: 'none',
  c1_crank: '25m',
  c2_malthus: 'same',
  c2_bomb: 'no',
  c3_size: 'big',
  c4_split: '48000',
  c5_cheat: 'honest',
  c5_ring: '1',
  c6_take: 'third',
  c7_ladder: 'all',
  c7_stuck: 'nothing',
  c8_slack: 'all',
};

export interface SaveState {
  version: number;
  currentSlideId: string | null;
  currentChapter: number;
  furthestChapter: number;
  placedFloors: number[];
  bets: Record<string, string>;
  choices: Record<string, string>;
  soundEnabled: boolean;
}

function defaultState(): SaveState {
  return {
    version: STORE_VERSION,
    currentSlideId: null,
    currentChapter: 0,
    furthestChapter: 0,
    placedFloors: [],
    bets: {},
    choices: {},
    soundEnabled: true,
  };
}

function getStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export class GameStore {
  private state: SaveState;
  private listeners = new Set<() => void>();

  constructor() {
    this.state = this.load();
  }

  private load(): SaveState {
    const storage = getStorage();
    if (!storage) return defaultState();
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      if (parsed.version !== STORE_VERSION) return defaultState();
      return {
        version: STORE_VERSION,
        currentSlideId: typeof parsed.currentSlideId === 'string' ? parsed.currentSlideId : null,
        currentChapter: typeof parsed.currentChapter === 'number' ? parsed.currentChapter : 0,
        furthestChapter: typeof parsed.furthestChapter === 'number' ? parsed.furthestChapter : 0,
        placedFloors: Array.isArray(parsed.placedFloors)
          ? parsed.placedFloors.filter((n): n is number => typeof n === 'number' && n >= 1 && n <= 7)
          : [],
        bets: parsed.bets && typeof parsed.bets === 'object' ? { ...parsed.bets } : {},
        choices: parsed.choices && typeof parsed.choices === 'object' ? { ...parsed.choices } : {},
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      };
    } catch {
      return defaultState();
    }
  }

  private save(): void {
    const storage = getStorage();
    if (storage) {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      } catch {
        // Ignore storage quota / private mode failures.
      }
    }
    this.listeners.forEach((fn) => fn());
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  snapshot(): SaveState {
    return {
      ...this.state,
      placedFloors: [...this.state.placedFloors],
      bets: { ...this.state.bets },
      choices: { ...this.state.choices },
    };
  }

  hasProgress(): boolean {
    return (
      this.state.currentSlideId !== null &&
      this.state.currentSlideId !== 'c0_title'
    );
  }

  getCurrentSlideId(): string | null {
    return this.state.currentSlideId;
  }

  getFurthestChapter(): number {
    return this.state.furthestChapter;
  }

  getPlacedFloors(): number[] {
    return [...this.state.placedFloors];
  }

  hasPlacedFloor(floor: number): boolean {
    return this.state.placedFloors.includes(floor);
  }

  setSlide(slideId: string, chapter: number): void {
    this.state.currentSlideId = slideId;
    this.state.currentChapter = chapter;
    if (chapter > this.state.furthestChapter) {
      this.state.furthestChapter = chapter;
    }
    this.save();
  }

  placeFloor(floor: number): void {
    if (floor >= 1 && floor <= 7 && !this.state.placedFloors.includes(floor)) {
      this.state.placedFloors = [...this.state.placedFloors, floor].sort((a, b) => a - b);
      this.save();
    }
  }

  recordBet(betId: string, option: string): void {
    this.state.bets[betId] = option;
    this.save();
  }

  getBet(betId: string): string | undefined {
    return this.state.bets[betId];
  }

  recordChoice(choiceId: string, option: string): void {
    this.state.choices[choiceId] = option;
    this.save();
  }

  getChoice(choiceId: string): string | undefined {
    return this.state.choices[choiceId];
  }

  scoreSummary(): { right: number; total: number } {
    const ids = Object.keys(SCORED_BET_ANSWERS) as ScoredBetId[];
    let right = 0;
    for (const id of ids) {
      if (this.state.bets[id] === SCORED_BET_ANSWERS[id]) right++;
    }
    return { right, total: ids.length };
  }

  isSoundEnabled(): boolean {
    if (getFlags().mute) return false;
    return this.state.soundEnabled;
  }

  setSoundEnabled(on: boolean): void {
    this.state.soundEnabled = on;
    this.save();
  }

  toggleSound(): boolean {
    this.setSoundEnabled(!this.state.soundEnabled);
    return this.isSoundEnabled();
  }

  reset(): void {
    const keepSound = this.state.soundEnabled;
    this.state = defaultState();
    this.state.soundEnabled = keepSound;
    this.save();
  }
}

export const store = new GameStore();
