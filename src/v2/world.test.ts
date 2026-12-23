import { describe, expect, it } from 'vitest';
import { skeletonBeats } from './floors/skeleton';
import { fieldLimit } from '../sim/kernel';
import {
  V2_STORAGE_KEY,
  createDefaultWorld,
  foldWorldToBeat,
  loadWorld,
  restoreSnapshotKeepingSticky,
  saveWorld,
} from './world';

function memoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => { data.delete(k); },
    setItem: (k, v) => { data.set(k, v); },
  };
}

describe('v2 world state', () => {
  it('folds settle over skeleton beats cleanly', () => {
    const atTap = foldWorldToBeat(skeletonBeats, 's1_tap');
    expect(atTap.floors).toEqual([]);
    expect(atTap.field.sacks).toBe(fieldLimit(false));

    const atBet = foldWorldToBeat(skeletonBeats, 's2_bet');
    expect(atBet.floors).toEqual([1]);
    expect(atBet.field.recipe).toBe(true);
    expect(atBet.field.gas).toBe(1);
    expect(atBet.field.sacks).toBe(fieldLimit(true, 1));

    const atHold = foldWorldToBeat(skeletonBeats, 's3_hold');
    expect(atHold.floors).toEqual([1]);
    expect(atHold.field.gas).toBe(0);
    expect(atHold.field.sacks).toBe(fieldLimit(true, 0));
  });

  it('restores a previous snapshot on Back without rolling back bets, choices, or sound', () => {
    const snap = createDefaultWorld('s1_tap');
    snap.floors = [];
    const cur = createDefaultWorld('s2_bet');
    cur.floors = [1];
    cur.bets.f1_gas = '20';
    cur.choices.stranger = 'trade';
    cur.sound = false;
    cur.furthest = 's3_hold';

    const restored = restoreSnapshotKeepingSticky(snap, cur);
    expect(restored.beat).toBe('s1_tap');
    expect(restored.floors).toEqual([]);
    expect(restored.bets.f1_gas).toBe('20');
    expect(restored.choices.stranger).toBe('trade');
    expect(restored.sound).toBe(false);
    expect(restored.furthest).toBe('s3_hold');
  });

  it('saves and reloads known beats cleanly', () => {
    const storage = memoryStorage();
    const w = createDefaultWorld('s2_bet');
    w.furthest = 's2_bet';
    w.floors = [1];
    w.bets.f1_gas = '10';
    saveWorld(w, storage);

    const loaded = loadWorld(['s1_tap', 's2_bet', 's3_hold'], 's1_tap', storage);
    expect(loaded.beat).toBe('s2_bet');
    expect(loaded.floors).toEqual([1]);
    expect(loaded.bets.f1_gas).toBe('10');
  });

  it('discards the entire saved game when the saved beat id is unknown', () => {
    const storage = memoryStorage();
    const skeletonSave = createDefaultWorld('s2_bet');
    skeletonSave.floors = [1];
    skeletonSave.bets.f1_gas = '20';
    skeletonSave.choices.stranger = 'trade';
    skeletonSave.sound = false;
    saveWorld(skeletonSave, storage);

    // Real slice beat list does not contain s2_bet.
    const realLoaded = loadWorld(['f0_title', 'f0_dare', 'f1_field'], 'f0_title', storage);
    expect(realLoaded).toEqual(createDefaultWorld('f0_title'));
    expect(storage.getItem(V2_STORAGE_KEY)).toBeNull();
  });

  it('discards saves with a mismatched version or unknown furthest beat', () => {
    const storage = memoryStorage();
    storage.setItem(V2_STORAGE_KEY, JSON.stringify({ ...createDefaultWorld('s1_tap'), version: 99 }));
    expect(loadWorld(['s1_tap', 's2_bet'], 's1_tap', storage)).toEqual(createDefaultWorld('s1_tap'));

    storage.setItem(V2_STORAGE_KEY, JSON.stringify({ ...createDefaultWorld('s1_tap'), furthest: 'old_removed_beat' }));
    expect(loadWorld(['s1_tap', 's2_bet'], 's1_tap', storage)).toEqual(createDefaultWorld('s1_tap'));
  });
});
