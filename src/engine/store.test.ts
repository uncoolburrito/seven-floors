import { describe, expect, it } from 'vitest';
import { GameStore } from './store';

describe('GameStore', () => {
  it('tracks placed floors and bet scores', () => {
    const s = new GameStore();
    s.reset();
    s.placeFloor(1);
    s.placeFloor(2);
    expect(s.getPlacedFloors()).toEqual([1, 2]);
    s.recordBet('c1_work', 'none');
    s.recordBet('c1_crank', '30s');
    expect(s.scoreSummary()).toEqual({ right: 1, total: 12 });
  });
});
