/**
 * The v2 slice's promises, as tests (docs/HANDOFF-v2.md).
 *
 * Same convention as kernel.test.ts: each test name is something the game says or shows.
 * If a test fails after you change kernel.ts, either put the number back or change the
 * words in the script. kernel.test.ts is not touched by v2 and must stay green.
 */
import { describe, expect, it } from 'vitest';
import * as K from './kernel';

const last = <T>(a: readonly T[]): T => a[a.length - 1]!;

describe('v2 chapter 0: the dare', () => {
  it('the counter on the heap runs to 400 parts and about 100 materials', () => {
    expect(K.TOASTER.parts).toBe(400);
    expect(K.TOASTER.materials).toBe(100);
  });

  it('his toaster runs for about five seconds', () => {
    expect(K.TOASTER.ranSeconds).toBe(5);
  });
});

describe('v2 floor 1: the pile and the plate', () => {
  it('ten villagers and a full pile of 10: the plate reads 1.0×', () => {
    expect(K.plate({ villagers: K.HAMLET, sacks: K.fieldLimit(false) }).toFixed(1)).toBe('1.0');
  });

  it('every sack is a tenth of a helping, so the plate fills as you tap', () => {
    const readings = [0, 1, 5, 10].map((sacks) => K.plate({ villagers: K.HAMLET, sacks }).toFixed(1));
    expect(readings).toEqual(['0.0', '0.1', '0.5', '1.0']);
  });

  it('taps past the limit are wasted: fifteen taps, ten sacks, five wasted', () => {
    const limit = K.fieldLimit(false);
    expect(15 - K.harvest(15, limit)).toBe(5);
  });

  it('the first bet: work twice as hard and you get twice as much, a bit more or none. It is none', () => {
    expect(K.SLICE_BET_OPTIONS.f1_work).toEqual(['twice', 'bit', 'none']);
    expect(K.sliceBetAnswer('f1_work')).toBe('none');
  });

  it('with the recipe and a pile of 40 the plate reads 4.0×: four times what they need', () => {
    expect(K.plate({ villagers: K.HAMLET, sacks: K.fieldLimit(true) }).toFixed(1)).toBe('4.0');
  });

  it('the valve has five stops and the pile follows it down: 40, 33, 25, 18, 10', () => {
    expect(K.GAS_STOPS).toEqual([1, 0.75, 0.5, 0.25, 0]);
    expect(K.GAS_STOPS.map((gas) => K.fieldLimit(true, gas))).toEqual([40, 33, 25, 18, 10]);
  });

  it('and the plate with it: 4.0, 3.3, 2.5, 1.8, 1.0', () => {
    const readings = K.GAS_STOPS.map((gas) =>
      K.plate({ villagers: K.HAMLET, sacks: K.fieldLimit(true, gas) }).toFixed(1),
    );
    expect(readings).toEqual(['4.0', '3.3', '2.5', '1.8', '1.0']);
  });

  it('shut the gas and nobody starves: the soil still gives its 10', () => {
    expect(K.fieldLimit(true, 0)).toBe(K.fieldLimit(false));
    expect(K.plate({ villagers: K.HAMLET, sacks: K.fieldLimit(true, 0) })).toBeGreaterThanOrEqual(1);
  });

  it('the gas bet: 20, 10 or 0, and the pile ends up at 10', () => {
    expect(K.SLICE_BET_OPTIONS.f1_gas).toEqual(['20', '10', '0']);
    expect(K.sliceBetAnswer('f1_gas')).toBe('10');
  });

  it('four seconds on the crank, when the bet appears: about a tenth of a watt-hour', () => {
    expect(K.crankWh(4)).toBeCloseTo(0.11, 2);
  });

  it('the heat bet: 30 seconds, 3 minutes or 25 minutes, and it is 25 minutes', () => {
    expect(K.SLICE_BET_OPTIONS.f1_heat).toEqual(['30s', '3m', '25m']);
    expect(K.sliceBetAnswer('f1_heat')).toBe('25m');
  });

  it('the stamps on floor 1 land on the post, the works and the valve', () => {
    expect(K.stampIsRight(1, 'limit', 'post')).toBe(true);
    expect(K.stampIsRight(1, 'invention', 'works')).toBe(true);
    expect(K.stampIsRight(1, 'dependency', 'valve')).toBe(true);
    expect(K.stampIsRight(1, 'dependency', 'works')).toBe(false);
  });
});

describe('v2 the bridge', () => {
  it('thirty villagers eating from the field of 40: the plate reads 1.3×', () => {
    expect(K.TOWN_SIZES[0]).toBe(30);
    expect(K.plate({ villagers: K.TOWN_SIZES[0], sacks: K.fieldLimit(true) }).toFixed(1)).toBe('1.3');
  });

  it('give the stranger a sack and the pile is 39: the plate still reads 1.3×, then 2.3× and 3.3×', () => {
    const short = { villagers: K.TOWN_SIZES[0], sacks: K.fieldLimit(true) - 1 };
    expect(K.plate(short).toFixed(1)).toBe('1.3');
    expect(K.plate({ ...short, money: true }).toFixed(1)).toBe('2.3');
    expect(K.plate({ ...short, money: true, bank: true }).toFixed(1)).toBe('3.3');
  });
});

describe('v2 the lines', () => {
  it('the village ring is the ring from chapter 3: thirty villagers, ninety lines', () => {
    const ring = K.ringLinks(30);
    expect(ring).toHaveLength(90);
    const key = ([a, b]: readonly [number, number]): string => `${Math.min(a, b)}-${Math.max(a, b)}`;
    const fromChapter3 = K.knowledgeRun({ connectivity: 1 }).links.map(key).sort();
    expect(ring.map(key).sort()).toEqual(fromChapter3);
  });

  it('a ring of six with one line each side has six lines, and no line is drawn twice', () => {
    expect(K.ringLinks(6, 1)).toHaveLength(6);
    const opposite = K.ringLinks(6, 3);
    expect(new Set(opposite.map(([a, b]) => `${Math.min(a, b)}-${Math.max(a, b)}`)).size).toBe(opposite.length);
    expect(opposite).toHaveLength(15);
  });

  it('gossip runs down every line one hop at a time and all 29 others have heard within five hops', () => {
    for (const start of [0, 7, 29]) {
      const waves = K.hopsFrom(30, K.ringLinks(30), start);
      expect(waves[0]).toEqual([start]);
      expect(waves.length - 1).toBe(5);
      expect(waves.flat()).toHaveLength(30);
      expect(new Set(waves.flat()).size).toBe(30);
    }
  });

  it('the first hop reaches the three on each side', () => {
    expect(K.hopsFrom(30, K.ringLinks(30), 0)[1]).toEqual([1, 2, 3, 27, 28, 29]);
  });

  it('with no lines nobody hears', () => {
    expect(K.hopsFrom(30, [], 4)).toEqual([[4]]);
  });
});

describe('v2 floor 5: the cheat, season by season', () => {
  it('the season-by-season table is the same haul the town dial has always read', () => {
    for (const size of K.TOWN_SIZES) {
      for (const sheriff of [false, true]) {
        expect(K.cheatSeasons(size, sheriff).map((s) => s.cheat)).toEqual(K.cheatHaulBySeason(size, sheriff));
      }
    }
  });

  it('an honest trade earns each side 2; the cheat grabs 3 and his victim is down 1', () => {
    expect(K.cheatSeasons(30)[0]!.took).toBe(K.TRADE.cheat);
    expect(K.TRADE.cheat).toBe(3);
    expect(K.TRADE.victim).toBe(-1);
    expect(K.TRADE.honest).toBe(2);
  });

  it('after one season, when you bet, the cheat is ahead 3 to 2', () => {
    const first = K.cheatSeasons(30)[0]!;
    expect(first.cheat).toBe(3);
    expect(first.honest).toBe(2);
  });

  it('tell the village: by the end of that season all 29 have heard, and nobody trades with him again', () => {
    const seasons = K.cheatSeasons(30);
    expect(seasons[0]!.heard).toBe(29);
    expect(seasons[0]!.heardShare).toBe(1);
    for (const s of seasons.slice(1)) {
      expect(s.willing).toBe(0);
      expect(s.took).toBe(0);
    }
  });

  it('your purse climbs 2 a season: 2, 4, 6 and on to 20', () => {
    expect(K.cheatSeasons(30).map((s) => s.honest)).toEqual([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
  });

  it('nine refusals later: the cheat 3, an honest villager 20', () => {
    const end = last(K.cheatSeasons(30));
    expect(end.season).toBe(10);
    expect(Math.round(end.cheat)).toBe(3);
    expect(end.honest).toBe(20);
  });

  it('the village bet: the cheat or an honest villager, and it is the honest villager', () => {
    expect(K.SLICE_BET_OPTIONS.f5_gossip).toEqual(['cheat', 'honest']);
    expect(K.sliceBetAnswer('f5_gossip')).toBe('honest');
  });

  it('gossip reaches everyone in a village of 30 or a town of 150, and 1.5% of a town of 10,000', () => {
    expect(K.gossipReachShare(30)).toBe(1);
    expect(K.gossipReachShare(150)).toBe(1);
    expect(K.gossipReachShare(1000)).toBeCloseTo(0.15, 3);
    expect(K.gossipReachShare(10000)).toBeCloseTo(0.015, 4);
    expect(K.gossipReachShare(1000000)).toBeLessThan(0.0002);
  });

  it('in the town of 10,000 his purse reads 3, 6, 9, 12, 15, 17, 20, 23, 25, 28', () => {
    expect(K.cheatSeasons(10000).map((s) => Math.round(s.cheat))).toEqual([3, 6, 9, 12, 15, 17, 20, 23, 25, 28]);
  });

  it('the first two seasons there, played by hand, each still pay him about 3', () => {
    const [one, two] = K.cheatSeasons(10000);
    expect(one!.took).toBe(3);
    expect(two!.took).toBeGreaterThan(2.9);
  });

  it('you tell everyone you can reach, and after ten seasons 14% of the town has heard', () => {
    expect(last(K.cheatSeasons(10000)).heardShare).toBeCloseTo(0.14, 2);
  });

  it('the town bet: in a town of 10,000 the cheat ends up richer, 28 to 20', () => {
    expect(K.SLICE_BET_OPTIONS.f5_town).toEqual(['cheat', 'honest']);
    expect(K.sliceBetAnswer('f5_town')).toBe('cheat');
    expect(Math.round(K.cheatHaul(10000))).toBe(28);
    expect(K.honestHaul()).toBe(20);
  });

  it('the cheat loses in towns of 30, 150 and 1,000 and wins in towns of 10,000 and 1,000,000', () => {
    expect(K.TOWN_SIZES.map((size) => K.cheatBeatsHonest(size))).toEqual([false, false, false, true, true]);
  });

  it('replays at the other sizes read 3, 3, 16 and 30 for the cheat against 20', () => {
    const sizes = [30, 150, 1000, 1000000];
    expect(sizes.map((size) => Math.round(last(K.cheatSeasons(size)).cheat))).toEqual([3, 3, 16, 30]);
  });
});

describe('v2 floor 5: six strangers and one coin', () => {
  it('drag any good to any other stranger and somebody says no', () => {
    for (let a = 0; a < 6; a++) {
      for (let b = 0; b < 6; b++) {
        if (a === b) continue;
        const answer = K.ringSwap(6, a, b);
        expect(answer.ok).toBe(false);
        expect([a, b]).toContain(answer.refuser);
        expect(answer.wants).not.toBe(answer.offered);
        expect(answer.wants).toBe((answer.refuser + 1) % 6);
      }
    }
  });

  it('offer flour to the pin-maker: "I don\'t want your flour. I want cloth."', () => {
    // Goods in ring order: 0 wheat, 1 flour, 2 bread, 3 pins, 4 cloth, 5 pots.
    expect(K.ringSwap(6, 1, 3)).toEqual({ ok: false, refuser: 3, offered: 1, wants: 4 });
  });

  it('offer flour to the one who wants it and it is the flour-maker who says no: "I don\'t want your wheat. I want bread."', () => {
    expect(K.ringSwap(6, 1, 0)).toEqual({ ok: false, refuser: 1, offered: 0, wants: 2 });
  });

  it('only two people who each want what the other makes can swap', () => {
    expect(K.ringSwap(2, 0, 1).ok).toBe(true);
  });

  it('the coin bet: 6, 3 or 1 coins, and it takes 1', () => {
    expect(K.SLICE_BET_OPTIONS.f5_coin).toEqual(['6', '3', '1']);
    expect(K.sliceBetAnswer('f5_coin')).toBe('1');
  });

  it('drop the coin on any of the six: one coin, six trades, and it is back where it started', () => {
    for (let start = 0; start < 6; start++) {
      const trades = K.coinRingFrom(6, start);
      expect(trades).toHaveLength(6);
      expect(trades[0]!.buyer).toBe(start);
      expect(last(trades).seller).toBe(start);
      expect(new Set(trades.map((t) => t.buyer)).size).toBe(6);
      expect(new Set(trades.map((t) => t.seller)).size).toBe(6);
      // The coin is handed on: each seller is the next buyer.
      for (let i = 1; i < trades.length; i++) expect(trades[i]!.buyer).toBe(trades[i - 1]!.seller);
    }
    expect(K.coinRingFrom(6, 0)).toEqual(K.coinRing(6).trades);
  });

  it('once the coin has gone round, the plate holds one more helping: 2.3×', () => {
    expect(K.plate({ villagers: 30, sacks: 40, money: true }).toFixed(1)).toBe('2.3');
  });
});

describe('v2 floor 5: the bank, with you free to move', () => {
  const patchCases: K.BankPatches[] = [
    {},
    { lender: true },
    { insurance: true },
    { lender: true, insurance: true },
    { depositors: 8, vault: 3 },
    { depositors: 40, vault: 1, lender: true },
  ];

  it('it is the same bank: joining at once, or never, gives exactly what bankRun gives', () => {
    for (const patch of patchCases) {
      const { playerPlace: placeIn, ...joined } = K.bankRunJoiningAt(1, patch);
      const { playerPlace: placeOut, ...stayed } = K.bankRunJoiningAt(null, patch);
      expect(joined).toEqual(K.bankRun({ playerJoins: true, ...patch }));
      expect(stayed).toEqual(K.bankRun({ playerJoins: false, ...patch }));
      expect(placeIn).toBe(2);
      expect(placeOut).toBeNull();
    }
  });

  it('twenty leave a coin each; she keeps 2 and lends 18; the works goes up and the plate reads 3.3×', () => {
    expect(K.BANK.depositors).toBe(20);
    expect(K.BANK.vault).toBe(2);
    expect(K.BANK.depositors - K.BANK.vault).toBe(18);
    expect(K.plate({ villagers: 30, sacks: 40, money: true, bank: true }).toFixed(1)).toBe('3.3');
  });

  it('it is the bank v1 has always had: twenty depositors and 2 in the vault, with nothing passed in', () => {
    const run = K.bankRun({ playerJoins: false });
    expect(run.paid).toHaveLength(K.BANK.vault);
    expect(run.paid.length + run.unpaid.length).toBe(K.BANK.depositors);
  });

  it('get in line before anyone else moves and you are second: paid', () => {
    const run = K.bankRunJoiningAt(1);
    expect(run.playerPlace).toBe(2);
    expect(run.playerPaid).toBe(true);
    expect(run.failed).toBe(true);
  });

  it('wait for even one villager to go first and you are too late, wherever you join', () => {
    for (let lineLength = 2; lineLength <= 19; lineLength++) {
      const run = K.bankRunJoiningAt(lineLength);
      expect(run.playerPlace).toBe(lineLength + 1);
      expect(run.playerPaid).toBe(false);
      expect(run.playerKeepsCoin).toBe(false);
      expect(run.paid).toHaveLength(2);
    }
  });

  it('leave it, the bank is fine: you lose your coin, and so do 17 others', () => {
    const run = K.bankRunJoiningAt(null);
    expect(run.playerKeepsCoin).toBe(false);
    expect(run.unpaid).toHaveLength(18);
  });

  it('whenever you join, the line that had already formed is the same line', () => {
    const alone = K.bankRunJoiningAt(null).queue;
    for (let lineLength = 1; lineLength <= 19; lineLength++) {
      const run = K.bankRunJoiningAt(lineLength);
      expect(run.queue.slice(0, lineLength)).toEqual(alone.slice(0, lineLength));
      expect(run.queue[lineLength]).toBe(1);
      expect(run.queue).toHaveLength(20);
    }
  });

  it('the bank falls and the plate drops back to 2.3×', () => {
    const run = K.bankRunJoiningAt(null);
    expect(K.plate({ villagers: 30, sacks: 40, money: true, bank: !run.failed }).toFixed(1)).toBe('2.3');
  });

  it('a lender of last resort: the line stops at five, everyone in it is paid, the bank stands', () => {
    const run = K.bankRunJoiningAt(null, { lender: true });
    expect(run.queue).toHaveLength(5);
    expect(run.paid).toHaveLength(5);
    expect(run.failed).toBe(false);
  });

  it('with the lender you keep your coin whether you run, run late or stay', () => {
    for (const joinsAt of [1, 3, 5, null]) {
      const run = K.bankRunJoiningAt(joinsAt, { lender: true });
      expect(run.failed).toBe(false);
      expect(run.playerKeepsCoin).toBe(true);
    }
    // The line has calmed at five. Wait for a sixth and it never comes.
    expect(K.bankRunJoiningAt(6, { lender: true }).playerPlace).toBeNull();
  });

  it('deposit insurance: nobody bothers to queue, and the bank stands', () => {
    const run = K.bankRunJoiningAt(null, { insurance: true });
    expect(run.queue).toEqual([0]);
    expect(run.failed).toBe(false);
    expect(K.bankRunJoiningAt(1, { insurance: true }).queue).toEqual([0, 1]);
    // You wait for a second villager to move. None does.
    expect(K.bankRunJoiningAt(2, { insurance: true }).playerPlace).toBeNull();
  });

  it('patched and standing, the plate is back to 3.3×', () => {
    for (const patch of [{ lender: true }, { insurance: true }]) {
      const run = K.bankRunJoiningAt(null, patch);
      expect(K.plate({ villagers: 30, sacks: 40, money: true, bank: !run.failed }).toFixed(1)).toBe('3.3');
    }
  });

  it('the stamps on floor 5 land on the reach, the coin or the bank, and the promise', () => {
    expect(K.stampIsRight(5, 'limit', 'reach')).toBe(true);
    expect(K.stampIsRight(5, 'invention', 'coin')).toBe(true);
    expect(K.stampIsRight(5, 'invention', 'bank')).toBe(true);
    expect(K.stampIsRight(5, 'dependency', 'promise')).toBe(true);
    expect(K.stampIsRight(5, 'dependency', 'bank')).toBe(false);
    expect(K.stampIsRight(5, 'limit', 'works')).toBe(false);
    expect(K.stampIsRight(2, 'limit', 'post')).toBe(false);
  });

  it('the Bitcoin card belongs on floor 5 and on no other', () => {
    expect([1, 2, 3, 4, 5].filter((floor) => K.cardIsRight('bitcoin', floor))).toEqual([5]);
  });
});

describe('v2 additions are deterministic', () => {
  it('same inputs, same outputs', () => {
    expect(K.cheatSeasons(1000)).toEqual(K.cheatSeasons(1000));
    expect(K.bankRunJoiningAt(4)).toEqual(K.bankRunJoiningAt(4));
    expect(K.hopsFrom(30, K.ringLinks(30), 11)).toEqual(K.hopsFrom(30, K.ringLinks(30), 11));
  });
});
