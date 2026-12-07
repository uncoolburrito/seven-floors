/**
 * The script's promises, as tests.
 *
 * Each test name is a line the game says or shows. If a test fails after you
 * change kernel.ts, either put the number back or change the words in the script.
 */
import { describe, expect, it } from 'vitest';
import * as K from './kernel';

const last = <T>(a: readonly T[]): T => a[a.length - 1]!;

describe('chapter 1: stuff', () => {
  it('the soil gives 10 sacks and no more, however hard you tap', () => {
    const limit = K.fieldLimit(false);
    expect(limit).toBe(10);
    expect(K.harvest(10, limit)).toBe(10);
    expect(K.harvest(25, limit)).toBe(10);
  });

  it('the ammonia recipe moves the limit from 10 to 40', () => {
    expect(K.fieldLimit(true, 1)).toBe(40);
  });

  it('closing the gas valve takes the limit back to 10', () => {
    expect(K.fieldLimit(true, 0)).toBe(10);
    expect(K.fieldLimit(true, 0.5)).toBe(25);
  });

  it('the valve dial reads 40, 33, 25, 18, 10 as the gas is turned down', () => {
    expect([1, 0.75, 0.5, 0.25, 0].map((g) => K.fieldLimit(true, g))).toEqual([40, 33, 25, 18, 10]);
  });

  it('ten seconds of cranking makes about a quarter of a watt-hour', () => {
    expect(K.crankWh(10)).toBeCloseTo(0.28, 2);
  });

  it('one slice of toast takes about 25 minutes of cranking', () => {
    expect(K.crankMinutesForToast()).toBeGreaterThan(24);
    expect(K.crankMinutesForToast()).toBeLessThan(26);
  });
});

describe('chapter 2: people', () => {
  it('four times the food: after seven generations each villager eats exactly what they did before', () => {
    const pop = K.malthusRun(10, 40, 7);
    expect(pop).toEqual([10, 15, 23, 31, 35, 38, 39, 40]);
    expect(K.foodPerHead(pop[0]!, 40)).toBe(4);
    expect(K.foodPerHead(last(pop), 40)).toBe(1);
  });

  it('the plate reads 4.0, 2.7, 1.7, 1.3, 1.1, 1.1, 1.0, 1.0 over those seven generations', () => {
    const plate = K.malthusRun(10, 40, 7).map((p) => K.foodPerHead(p, 40).toFixed(1));
    expect(plate).toEqual(['4.0', '2.7', '1.7', '1.3', '1.1', '1.1', '1.0', '1.0']);
  });

  it('the village grows every generation until it fills the field, then stops', () => {
    const pop = K.malthusRun(10, 40, 12);
    for (let i = 1; i < pop.length; i++) expect(pop[i]!).toBeGreaterThanOrEqual(pop[i - 1]!);
    expect(last(pop)).toBe(40);
  });

  it('a village bigger than its field shrinks back', () => {
    expect(K.malthusStep(60, 40)).toBeLessThan(60);
  });

  it('both levers high, or both low: the village holds steady', () => {
    expect(K.transitionStep(40, 'high', 'high')).toBeCloseTo(40);
    expect(K.transitionStep(40, 'low', 'low')).toBeCloseTo(40);
  });

  it('deaths low, births still high: the village grows by 30% a generation', () => {
    expect(K.transitionStep(40, 'high', 'low')).toBeCloseTo(52);
  });

  it('waiting eight generations between the levers makes the village about eight times bigger', () => {
    expect(K.transitionGap(8)).toBeGreaterThan(8);
    expect(K.transitionGap(8)).toBeLessThan(8.5);
  });

  it('the levers readout: 40 villagers become 52, 68, 88, 114, 149, 193, 251, 326', () => {
    let pop = 40;
    const seen: number[] = [];
    for (let g = 0; g < 8; g++) {
      pop = K.transitionStep(pop, 'high', 'low');
      seen.push(Math.round(pop));
    }
    expect(seen).toEqual([52, 68, 88, 114, 149, 193, 251, 326]);
  });
});

describe('chapter 3: know-how', () => {
  it('after 50 seasons, villages of 10, 100 and 1,000 have 1, 10 and 100 recipes', () => {
    expect([10, 100, 1000].map((n) => K.recipesAfter(n, 50))).toEqual([1, 10, 100]);
  });

  it('the line stays flat for most of the run, then goes vertical', () => {
    const run = K.engineRun();
    const end = last(run);
    const bend = K.takeoffSeason(run, 1.5);
    expect(end.perHead).toBeGreaterThanOrEqual(10);
    expect(bend).toBeGreaterThan(0.9 * end.season);
    // Before the bend, nobody is noticeably better off.
    for (const p of run) if (p.season < 0.9 * bend) expect(p.perHead).toBeLessThan(1.1);
  });

  it('the run always ends: the hold-to-run chart needs fewer than 2,000 seasons', () => {
    expect(last(K.engineRun()).season).toBeLessThan(2000);
  });

  it('with every line in place, all 10 recipes survive 60 seasons', () => {
    expect(last(K.knowledgeRun({ connectivity: 1 }).alive)).toBe(10);
  });

  it('with no lines, every recipe is lost', () => {
    expect(last(K.knowledgeRun({ connectivity: 0 }).alive)).toBe(0);
  });

  it('the dial reads 10, 10, 6, 1, 0 recipes at 100%, 50%, 25%, 10%, 0% of the lines', () => {
    const kept = K.KNOWLEDGE_LEVELS.map((c) => last(K.knowledgeRun({ connectivity: c }).alive));
    expect(kept).toEqual([10, 10, 6, 1, 0]);
  });

  it('that is not a fluke of one seed: fewer lines means fewer recipes on average', () => {
    const avg = K.KNOWLEDGE_LEVELS.map((c) => {
      let total = 0;
      for (let seed = 100; seed < 160; seed++) total += last(K.knowledgeRun({ connectivity: c, seed }).alive);
      return total / 60;
    });
    for (let i = 1; i < avg.length; i++) expect(avg[i]!).toBeLessThanOrEqual(avg[i - 1]!);
    expect(avg[0]!).toBeGreaterThan(9.5);
    expect(last(avg)).toBeLessThan(0.5);
  });
});

describe('chapter 4: work', () => {
  it('alone, one pin a day', () => {
    expect(K.pinsPerDay(1, false)).toBe(1);
  });

  it('ten people splitting eighteen steps make 48,000 pins a day, 4,800 each', () => {
    expect(K.PINS.steps).toBe(18);
    expect(K.pinsPerDay(10, true)).toBe(48000);
    expect(K.pinsPerDay(10, true) / 10).toBe(4800);
  });

  it('send one person home and the whole line stops', () => {
    expect(K.pinsPerDay(9, true)).toBe(0);
  });

  it('working alone, a missing neighbour costs you nothing', () => {
    expect(K.pinsPerDay(1, false)).toBe(1);
  });

  it('a market that wants 500 pins keeps ten specialists busy about 1% of the day', () => {
    expect(K.busyShare(500) * 100).toBeCloseTo(1.04, 1);
  });

  it('the market dial reads 0.2, 1.0, 2.1, 10, 21, 52 percent, then all day', () => {
    const read = (n: number): string => {
      const pct = K.busyShare(n) * 100;
      return pct >= 100 ? 'all day' : pct < 10 ? pct.toFixed(1) : String(Math.round(pct));
    };
    expect([100, 500, 1000, 5000, 10000, 25000, 48000, 100000].map(read)).toEqual([
      '0.2', '1.0', '2.1', '10', '21', '52', 'all day', 'all day',
    ]);
  });

  it('a market that wants 48,000 pins or more keeps them busy all day', () => {
    expect(K.busyShare(48000)).toBe(1);
    expect(K.busyShare(100000)).toBe(1);
  });
});

describe('chapter 5: coordination', () => {
  it('in a village of 30 the cheat ends with 3 and an honest villager with 20', () => {
    expect(K.cheatHaul(30)).toBeCloseTo(3);
    expect(K.honestHaul()).toBe(20);
  });

  it('after the first season nobody in the village will trade with the cheat', () => {
    const bySeason = K.cheatHaulBySeason(30);
    expect(bySeason[0]).toBeCloseTo(3);
    expect(last(bySeason)).toBeCloseTo(3);
  });

  it('the town-size dial reads 3, 3, 16, 28, 30 for the cheat', () => {
    const haul = [30, 150, 1000, 10000, 1000000].map((n) => Math.round(K.cheatHaul(n)));
    expect(haul).toEqual([3, 3, 16, 28, 30]);
  });

  it('honesty wins in towns up to 1,000 and loses in towns of 10,000 and more', () => {
    expect(K.cheatHaul(1000)).toBeLessThan(K.honestHaul());
    expect(K.cheatHaul(10000)).toBeGreaterThan(K.honestHaul());
  });

  it('six strangers in a ring cannot swap directly, and one coin clears all six trades', () => {
    const ring = K.coinRing(6);
    expect(ring.directSwapPossible).toBe(false);
    expect(ring.coinsNeeded).toBe(1);
    expect(ring.trades).toHaveLength(6);
    // The coin ends where it started.
    expect(last(ring.trades).seller).toBe(ring.trades[0]!.buyer);
  });

  it('the bank keeps 2 coins of 20: the first two in line are paid and it fails', () => {
    const run = K.bankRun({ playerJoins: false });
    expect(run.failed).toBe(true);
    expect(run.paid).toHaveLength(2);
    expect(run.unpaid).toHaveLength(18);
  });

  it('get in line at once and you are paid', () => {
    const run = K.bankRun({ playerJoins: true });
    expect(run.playerPaid).toBe(true);
    expect(run.failed).toBe(true);
  });

  it('leave your coin in the healthy bank and you lose it', () => {
    const run = K.bankRun({ playerJoins: false });
    expect(run.playerKeepsCoin).toBe(false);
  });

  it('with deposit insurance nobody else joins the line and the bank survives', () => {
    const run = K.bankRun({ playerJoins: false, insurance: true });
    expect(run.queue).toHaveLength(1);
    expect(run.failed).toBe(false);
    expect(run.playerKeepsCoin).toBe(true);
  });

  it('with a lender of last resort a short line forms, everyone is paid, and the bank survives', () => {
    const run = K.bankRun({ playerJoins: false, lender: true });
    expect(run.queue).toHaveLength(5);
    expect(run.paid).toHaveLength(5);
    expect(run.failed).toBe(false);
  });
});

describe('chapter 6: rules and power', () => {
  it('a bandit who rides through once gets 100', () => {
    expect(K.rovingRaid()).toBe(100);
  });

  it('take everything every year and you get nothing: they stop planting', () => {
    expect(K.banditRun(1).haul).toBe(0);
  });

  it('the take bet: everything gets 0, a tenth gets about 416, about a third gets about 687', () => {
    expect(Math.round(K.banditRun(1).haul)).toBe(0);
    expect(Math.round(K.banditRun(0.1).haul)).toBe(416);
    expect(Math.round(K.banditRun(0.3).haul)).toBe(687);
  });

  it('the take dial reads the haul and village worth shown in the script, in steps of 10%', () => {
    const table = Array.from({ length: 11 }, (_, t) => {
      const run = K.banditRun(t / 10);
      return [Math.round(run.haul), Math.round(run.villageWealth)];
    });
    expect(table).toEqual([
      [0, 673], [416, 475], [615, 346], [687, 260], [686, 203], [639, 164],
      [560, 137], [458, 120], [332, 108], [182, 102], [0, 100],
    ]);
  });

  it('about a third is the best take for the bandit', () => {
    let best = 0;
    for (let t = 0; t <= 10; t++) if (K.banditRun(t / 10).haul > K.banditRun(best / 10).haul) best = t;
    expect(best === 3 || best === 4).toBe(true);
    expect(K.banditRun(0.3).haul).toBeGreaterThan(K.rovingRaid());
  });

  it('the village is always better off the less he takes', () => {
    for (let t = 1; t <= 10; t++) {
      expect(K.banditRun(t / 10).villageWealth).toBeLessThan(K.banditRun((t - 1) / 10).villageWealth);
    }
  });

  it('with the sheriff watching, cheating loses money in a town of any size', () => {
    for (const n of [30, 150, 1000, 10000, 1000000]) {
      expect(K.cheatHaul(n, true)).toBeLessThan(0);
    }
  });

  it('the tied-hands switch reads 337 with his word alone and 687 with a council', () => {
    expect(Math.round(K.banditRun(0.3, false).haul)).toBe(337);
    expect(Math.round(K.banditRun(0.3, true).haul)).toBe(687);
  });

  it('with the sheriff, the cheat in the town of 10,000 ends on about -9', () => {
    expect(Math.round(K.cheatHaul(10000, true))).toBe(-9);
  });

  it('tying his hands roughly doubles his haul at the same take', () => {
    const ratio = K.banditRun(0.3, true).haul / K.banditRun(0.3, false).haul;
    expect(ratio).toBeGreaterThan(1.8);
    expect(ratio).toBeLessThan(2.3);
  });

  it('no rules, and you hold back: the pond is empty in the eighth season anyway', () => {
    const run = K.pondRun([1], false);
    expect(run.collapsedAt).toBe(7);
  });

  it('no rules, and you hold back: you land 7.5 fish and the other boats about 16.5', () => {
    const run = K.pondRun([1], false);
    expect(run.totals[0]!).toBeCloseTo(7.5, 1);
    expect(run.totals[3]!).toBeCloseTo(16.5, 1);
  });

  it('the tally line reads 7.5 for you and 16.7 for the other boats if you hold back, 12 and 12 with rules', () => {
    expect(K.pondTally(K.pondRun([1], false))).toEqual({ you: 7.5, others: 16.7 });
    expect(K.pondTally(K.pondRun([1], true))).toEqual({ you: 12, others: 12 });
    expect(Math.round(K.pondRun([1], true).finalStock)).toBe(83);
    expect(K.pondRun([1], true).seasons.map((s) => Math.round(s.stock))).toEqual([100, 95, 91, 89, 87, 86, 85, 84, 84, 84, 83, 83]);
  });

  it('no rules, and you hold back: the boats that grabbed land about twice what you do', () => {
    const run = K.pondRun([1], false);
    expect(run.totals[3]!).toBeGreaterThan(2 * run.totals[0]!);
  });

  it('no rules, and you grab three a season: the pond dies sooner', () => {
    const run = K.pondRun([3], false);
    expect(run.collapsedAt).not.toBeNull();
    expect(run.collapsedAt!).toBeLessThan(7);
  });

  it('with rules the pond never empties and settles above 80 fish', () => {
    const run = K.pondRun([1], true);
    expect(run.collapsedAt).toBeNull();
    expect(run.finalStock).toBeGreaterThan(80);
  });

  it('with rules, boat 7 gets a warning in the third season and falls back in line', () => {
    const run = K.pondRun([1], true);
    expect(run.seasons[2]!.caught).toEqual([7]);
    expect(run.seasons[2]!.penalty).toEqual(['warning']);
    expect(run.seasons[3]!.caught).toEqual([]);
  });

  it('with rules, grabbing every season leaves you with far less than playing fair', () => {
    const greedy = K.pondRun([3], true);
    const fair = K.pondRun([1], true);
    expect(greedy.totals[0]!).toBeLessThan(fair.totals[0]! / 4);
    expect(greedy.seasons[0]!.penalty).toEqual(['warning']);
    expect(greedy.seasons[1]!.penalty).toEqual(['fine']);
  });
});

describe('chapter 7: belief', () => {
  it('ladder village: tap anyone and all 30 stop going along, one at a time', () => {
    for (const tapped of [0, 5, 17, 29]) {
      const run = K.cascade(K.privateNumbers(30, tapped, 'ladder'), tapped);
      expect(run.total).toBe(30);
      expect(run.waves).toHaveLength(29);
      expect(run.waves.every((w) => w.length === 1)).toBe(true);
    }
  });

  it('the private numbers in the ladder village are 1, 2, 3 ... 29', () => {
    const numbers = K.privateNumbers(30, 4, 'ladder');
    expect(numbers[4]).toBe(0);
    expect(numbers.filter((_, i) => i !== 4).sort((a, b) => a - b)).toEqual(Array.from({ length: 29 }, (_, i) => i + 1));
  });

  it('change one number from 1 to 2 and nobody follows', () => {
    for (const tapped of [0, 5, 17, 29]) {
      const run = K.cascade(K.privateNumbers(30, tapped, 'stuck'), tapped);
      expect(run.total).toBe(1);
    }
  });

  it('the two villages differ in exactly one villager', () => {
    const a = K.privateNumbers(30, 9, 'ladder');
    const b = K.privateNumbers(30, 9, 'stuck');
    expect(a.filter((x, i) => x !== b[i])).toHaveLength(1);
  });
});

describe('chapter 8: press play', () => {
  it('flip the rule and the harvest is as big as the previous five put together', () => {
    expect(K.RULE_SWITCH.familyPlots / K.RULE_SWITCH.collective).toBe(5);
  });

  it('cutting spare capacity makes toast cheaper: 1.40, 1.20, 1.10, 1.00', () => {
    expect(K.SLACK_LEVELS.map((l) => K.toastPrice(l.spare))).toEqual([1.4, 1.2, 1.1, 1]);
  });

  it('one bad day stops 1, 5, 16, then all 24 suppliers as the spare is cut', () => {
    expect(K.SLACK_LEVELS.map((l) => K.slackCascade(l.spare).failed)).toEqual([1, 5, 16, 24]);
  });

  it('more spare never makes a bad day worse, whatever the seed', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const failed = K.SLACK_LEVELS.map((l) => K.slackCascade(l.spare, seed).failed);
      for (let i = 1; i < failed.length; i++) expect(failed[i]!).toBeGreaterThanOrEqual(failed[i - 1]!);
      expect(last(failed)).toBe(24);
    }
  });
});

describe('chapter 9: which floor is it on?', () => {
  it('there are eight cards and each has a best floor between 1 and 7', () => {
    expect(K.FLOOR_CARDS).toHaveLength(8);
    for (const c of K.FLOOR_CARDS) {
      expect(c.accept[0]!).toBeGreaterThanOrEqual(1);
      expect(c.accept[0]!).toBeLessThanOrEqual(7);
    }
  });

  it('bitcoin is on 5, love is on 2 or 7, climate is on 1 or 6', () => {
    expect(K.cardIsRight('bitcoin', 5)).toBe(true);
    expect(K.cardIsRight('bitcoin', 6)).toBe(false);
    expect(K.cardIsRight('love', 2) && K.cardIsRight('love', 7)).toBe(true);
    expect(K.cardIsRight('climate', 1) && K.cardIsRight('climate', 6)).toBe(true);
  });
});

describe('the kernel is deterministic', () => {
  it('same inputs, same outputs', () => {
    expect(K.knowledgeRun({ connectivity: 0.25 })).toEqual(K.knowledgeRun({ connectivity: 0.25 }));
    expect(K.slackCascade(0.2)).toEqual(K.slackCascade(0.2));
    expect(K.privateNumbers(30, 3, 'ladder')).toEqual(K.privateNumbers(30, 3, 'ladder'));
  });
});
