/** Persistent village state, versioned localStorage, Back snapshots, and settle folding (HANDOFF-v2 §5.2). */
import { HAMLET, TOWN_SIZES, fieldLimit } from '../sim/kernel';
import type { BeatId, Picks, World } from './types';

export const V2_STORAGE_KEY = 'seven_floors_v2';
export const V2_WORLD_VERSION = 2;

export function createDefaultWorld(startBeat: BeatId): World {
  return {
    version: 2,
    beat: startBeat,
    furthest: startBeat,
    floors: [],
    bets: {},
    choices: {},
    field: {
      recipe: false,
      gas: 1,
      sacks: fieldLimit(false),
    },
    heat: 'cold',
    village: { size: HAMLET },
    town: { size: TOWN_SIZES[0] },
    cheat: { shunned: false, topHat: false },
    money: false,
    bank: { state: 'none', patches: [] },
    sound: true,
  };
}

export function cloneWorld(world: World): World {
  return {
    version: 2,
    beat: world.beat,
    furthest: world.furthest,
    floors: [...world.floors],
    bets: { ...world.bets },
    choices: { ...world.choices },
    field: { ...world.field },
    heat: world.heat,
    village: { ...world.village },
    town: { ...world.town },
    cheat: { ...world.cheat },
    money: world.money,
    bank: {
      state: world.bank.state,
      patches: [...world.bank.patches],
    },
    sound: world.sound,
  };
}

function getStorage(storageOverride?: Storage | null): Storage | null {
  if (storageOverride !== undefined) return storageOverride;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Loads the saved village. Discards the entire save if the version mismatches
 * or if the saved beat id is not present in `knownBeatIds` (so skeleton saves
 * can never leak into the real slice).
 */
export function loadWorld(
  knownBeatIds: readonly BeatId[],
  defaultBeat: BeatId,
  storageOverride?: Storage | null,
): World {
  const storage = getStorage(storageOverride);
  if (!storage) return createDefaultWorld(defaultBeat);
  try {
    const raw = storage.getItem(V2_STORAGE_KEY);
    if (!raw) return createDefaultWorld(defaultBeat);
    const parsed = JSON.parse(raw) as Partial<World>;
    if (
      parsed.version !== V2_WORLD_VERSION ||
      typeof parsed.beat !== 'string' ||
      !knownBeatIds.includes(parsed.beat) ||
      typeof parsed.furthest !== 'string' ||
      !knownBeatIds.includes(parsed.furthest) ||
      !parsed.field ||
      !parsed.village ||
      !parsed.town ||
      !parsed.cheat ||
      !parsed.bank ||
      !Array.isArray(parsed.floors)
    ) {
      storage.removeItem(V2_STORAGE_KEY);
      return createDefaultWorld(defaultBeat);
    }
    return {
      version: 2,
      beat: parsed.beat,
      furthest: parsed.furthest,
      floors: parsed.floors.filter((f): f is number => typeof f === 'number' && f >= 1 && f <= 7),
      bets: parsed.bets && typeof parsed.bets === 'object' ? { ...parsed.bets } : {},
      choices: parsed.choices && typeof parsed.choices === 'object' ? { ...parsed.choices } : {},
      field: {
        recipe: Boolean(parsed.field.recipe),
        gas: typeof parsed.field.gas === 'number' ? parsed.field.gas : 1,
        sacks: typeof parsed.field.sacks === 'number' ? parsed.field.sacks : fieldLimit(false),
      },
      heat: parsed.heat === 'burning' ? 'burning' : 'cold',
      village: { size: typeof parsed.village.size === 'number' ? parsed.village.size : HAMLET },
      town: { size: typeof parsed.town.size === 'number' ? parsed.town.size : TOWN_SIZES[0] },
      cheat: { shunned: Boolean(parsed.cheat.shunned), topHat: Boolean(parsed.cheat.topHat) },
      money: Boolean(parsed.money),
      bank: {
        state: parsed.bank.state === 'open' || parsed.bank.state === 'failed' ? parsed.bank.state : 'none',
        patches: Array.isArray(parsed.bank.patches)
          ? parsed.bank.patches.filter((p): p is 'lender' | 'insurance' => p === 'lender' || p === 'insurance')
          : [],
      },
      sound: typeof parsed.sound === 'boolean' ? parsed.sound : true,
    };
  } catch {
    storage.removeItem(V2_STORAGE_KEY);
    return createDefaultWorld(defaultBeat);
  }
}

export function saveWorld(world: World, storageOverride?: Storage | null): void {
  const storage = getStorage(storageOverride);
  if (!storage) return;
  try {
    storage.setItem(V2_STORAGE_KEY, JSON.stringify(world));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

export function clearWorld(storageOverride?: Storage | null): void {
  const storage = getStorage(storageOverride);
  if (!storage) return;
  try {
    storage.removeItem(V2_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Restores a previous beat's world snapshot for Back, never rolling back bets,
 * stored choices, or sound preference.
 */
export function restoreSnapshotKeepingSticky(snapshot: World, current: World): World {
  const next = cloneWorld(snapshot);
  next.bets = { ...current.bets };
  next.choices = { ...current.choices };
  next.furthest = current.furthest;
  next.sound = current.sound;
  return next;
}

export interface SettleableBeat {
  id: BeatId;
  settle(world: World, picks: Picks): World;
}

/** Folds `settle` over all beats strictly before `targetId` (for deep links and tests). */
export function foldWorldToBeat(
  beats: readonly SettleableBeat[],
  targetId: BeatId,
  defaultPicks: Record<BeatId, Picks> = {},
): World {
  const startId = beats[0]?.id ?? targetId;
  let world = createDefaultWorld(startId);
  for (const beat of beats) {
    if (beat.id === targetId) break;
    world = beat.settle(cloneWorld(world), defaultPicks[beat.id] ?? {});
  }
  world.beat = targetId;
  world.furthest = targetId;
  return world;
}
