/** Shared small types for the v2 slice engine (HANDOFF-v2 §3.5, §3.6, §5.2, §5.3). */
import type { SliceBet, TOWN_SIZES } from '../sim/kernel';

export type BeatId = string;

export type PlotId = 'lot' | 'field' | 'green' | 'market';

export interface Point {
  x: number;
  y: number;
}

export interface Shot {
  plot: PlotId;
  x: number;
  y?: number;
  /** Zoom factor > 1 pulls the camera back to show more of the world. Defaults to 1. */
  zoom?: number;
}

export type Gesture = 'tap' | 'hold' | 'drag' | 'turn' | 'crank';

export type Token = 'sack' | 'coin' | 'good' | 'gossip' | 'bulb';

export type PeepPose = 'idle' | 'happy' | 'sad' | 'away';

export interface Thing {
  id: string;
  x: number;
  y: number;
  size: number;
  node?: SVGElement;
}

export interface LiveHandle {
  id: string;
  optionValue: string;
  el: HTMLButtonElement;
  thing: Thing;
  setMode(mode: 'pulse' | 'idle' | null): void;
  move(wx: number, wy: number): void;
  remove(): void;
}

export type Picks = Record<string, string>;

export type TownSize = (typeof TOWN_SIZES)[number];

export interface World {
  version: 2;
  beat: BeatId;
  furthest: BeatId;
  floors: number[];
  bets: Partial<Record<SliceBet, string>>;
  choices: {
    stranger?: 'trade' | 'keep';
    run?: 'first' | 'late' | 'stayed';
  };
  field: {
    recipe: boolean;
    gas: number;
    sacks: number;
  };
  heat: 'cold' | 'burning';
  village: { size: number };
  town: { size: number };
  cheat: { shunned: boolean; topHat: boolean };
  money: boolean;
  bank: {
    state: 'none' | 'open' | 'failed';
    patches: Array<'lender' | 'insurance'>;
  };
  sound: boolean;
}
