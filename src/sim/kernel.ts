/**
 * SEVEN FLOORS — simulation kernel
 *
 * Every toy in the game is a small, pure function in this file.
 * No DOM, no timers, no Math.random: the same inputs always give the same outputs.
 * The script makes promises ("the cheat ends up with 3, the honest villager with 20").
 * kernel.test.ts turns each promise into a test. If you change a number here,
 * a test will tell you which line of the script you just broke.
 *
 * The UI layer animates between the states these functions return.
 * It must never re-implement these rules.
 */

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

/** Small seeded random generator (mulberry32). Returns floats in [0, 1). */
export function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));

/** Fisher-Yates shuffle with a seeded generator. Returns a new array. */
export function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

/* ------------------------------------------------------------------ */
/* Chapter 1 — STUFF: the field and the crank                          */
/* ------------------------------------------------------------------ */

export const FIELD = {
  /** Sacks per season the soil gives on its own. */
  baseLimit: 10,
  /** Extra sacks per season with fertilizer at full gas. */
  fertilizerBonus: 30,
} as const;

/** The most the field can give this season. `gas` is the valve, 0 to 1. */
export function fieldLimit(fertilizer: boolean, gas = 1): number {
  return FIELD.baseLimit + (fertilizer ? Math.round(FIELD.fertilizerBonus * clamp(gas, 0, 1)) : 0);
}

/** Sacks harvested after `taps` taps. Taps past the limit do nothing. */
export function harvest(taps: number, limit: number): number {
  return Math.min(Math.max(0, Math.floor(taps)), limit);
}

export const CRANK = {
  /** Rough energy to toast one slice: a 1 kW toaster for 2.5 minutes. */
  toastWh: 42,
  /** What a fit person can sustain on a crank. */
  humanWatts: 100,
} as const;

/** Watt-hours produced by cranking for `seconds`. */
export function crankWh(seconds: number, watts: number = CRANK.humanWatts): number {
  return (watts * seconds) / 3600;
}

/** Minutes of cranking needed for one slice of toast. About 25. */
export function crankMinutesForToast(watts: number = CRANK.humanWatts): number {
  return (CRANK.toastWh / watts) * 60;
}

/* ------------------------------------------------------------------ */
/* Chapter 2 — PEOPLE: Malthus, then the two levers                    */
/* ------------------------------------------------------------------ */

/** Food per head. 1 means exactly enough. */
export function foodPerHead(pop: number, food: number): number {
  return food / pop;
}

/**
 * One generation of the Malthusian village.
 * Well-fed villages grow, hungry ones shrink, and the village drifts
 * toward the size the field can feed.
 */
export function malthusStep(pop: number, food: number): number {
  const growth = clamp(0.5 * (foodPerHead(pop, food) - 1), -0.3, 0.5);
  return Math.max(1, Math.round(pop * (1 + growth)));
}

/** Population for generations 0..gens (inclusive). */
export function malthusRun(pop0: number, food: number, gens: number): number[] {
  const out = [pop0];
  for (let g = 0; g < gens; g++) out.push(malthusStep(out[out.length - 1]!, food));
  return out;
}

export type Lever = 'high' | 'low';
export const LEVER_RATE: Record<Lever, number> = { high: 0.4, low: 0.1 };

/** One generation with the BIRTHS and DEATHS levers. Not rounded: the UI rounds for display. */
export function transitionStep(pop: number, births: Lever, deaths: Lever): number {
  return pop * (1 + LEVER_RATE[births] - LEVER_RATE[deaths]);
}

/** Growth factor after waiting `gens` generations with deaths low and births still high. */
export function transitionGap(gens: number): number {
  return Math.pow(1 + LEVER_RATE.high - LEVER_RATE.low, gens);
}

/* ------------------------------------------------------------------ */
/* Chapter 3 — KNOW-HOW: recipes, the engine, and losing the pile      */
/* ------------------------------------------------------------------ */

export const IDEAS = {
  /** Chance that one villager stumbles on a new recipe in one season. */
  perHeadPerSeason: 0.002,
  /** How much one recipe raises what the field can feed. */
  liftPerRecipe: 0.03,
} as const;

/** Recipes a village of fixed size has after `seasons`. Every recipe is shared by all. */
export function recipesAfter(villageSize: number, seasons: number, p: number = IDEAS.perHeadPerSeason): number {
  return Math.floor(villageSize * seasons * p + 1e-9);
}

export interface EnginePoint {
  season: number;
  pop: number;
  recipes: number;
  /** What the field can feed. */
  limit: number;
  /** Food per head: the line that stays flat, then doesn't. */
  perHead: number;
}

export interface EngineOptions {
  pop0?: number;
  limit0?: number;
  seasons?: number;
  /** Fastest a population can grow per season. This cap is what lets the pile outrun the mouths. */
  maxGrowth?: number;
  /** Stop once food per head reaches this. */
  stopAtPerHead?: number;
}

/**
 * Mouths and minds together. More people find more recipes, recipes raise the limit,
 * a higher limit feeds more people. Flat for a very long time, then vertical.
 */
export function engineRun(opts: EngineOptions = {}): EnginePoint[] {
  const { pop0 = 10, limit0 = 10, seasons = 4000, maxGrowth = 0.02, stopAtPerHead = 12 } = opts;
  let pop = pop0;
  let recipes = 0;
  let acc = 0;
  const out: EnginePoint[] = [];
  for (let s = 0; s <= seasons; s++) {
    const limit = limit0 * Math.pow(1 + IDEAS.liftPerRecipe, recipes);
    const perHead = limit / pop;
    out.push({ season: s, pop, recipes, limit, perHead });
    if (perHead >= stopAtPerHead) break;
    acc += IDEAS.perHeadPerSeason * pop;
    const found = Math.floor(acc);
    recipes += found;
    acc -= found;
    pop *= 1 + clamp(0.5 * (perHead - 1), -0.05, maxGrowth);
  }
  return out;
}

/** First season where food per head passes `level`. -1 if never. */
export function takeoffSeason(points: EnginePoint[], level = 1.5): number {
  const hit = points.find((p) => p.perHead >= level);
  return hit ? hit.season : -1;
}

/** Connection levels offered by the dial in chapter 3. */
export const KNOWLEDGE_LEVELS = [1, 0.5, 0.25, 0.1, 0] as const;
/** Seed chosen so the five levels tell a clean story; see the tests. */
export const KNOWLEDGE_SEED = 4;

export interface KnowledgeOptions {
  villagers?: number;
  recipes?: number;
  /** Each recipe starts out known by this many villagers. */
  holders?: number;
  /** Fraction of the lines between villagers that are kept, 0 to 1. */
  connectivity: number;
  seasons?: number;
  /** Chance per season that a villager is replaced by a newcomer who knows nothing. */
  turnover?: number;
  /** Chance per season of learning a recipe a linked neighbour knows. */
  learn?: number;
  seed?: number;
}

export interface KnowledgeResult {
  /** Recipes still known by at least one villager, season by season. */
  alive: number[];
  /** Links kept, as pairs of villager indices. */
  links: Array<[number, number]>;
  /** Final knowledge: knows[villager][recipe]. */
  knows: boolean[][];
}

/**
 * Know-how lives in the lines between people. Villagers are replaced over time
 * and newcomers learn only from neighbours. Cut the lines and the pile shrinks.
 */
export function knowledgeRun(opts: KnowledgeOptions): KnowledgeResult {
  const {
    villagers = 30,
    recipes = 10,
    holders = 3,
    connectivity,
    seasons = 60,
    turnover = 0.15,
    learn = 0.3,
    seed = KNOWLEDGE_SEED,
  } = opts;
  const rand = rng(seed);

  // Ring where everyone is linked to the three villagers on each side.
  const all: Array<[number, number]> = [];
  for (let i = 0; i < villagers; i++) {
    for (let d = 1; d <= 3; d++) all.push([i, (i + d) % villagers]);
  }
  const keep = Math.round(all.length * clamp(connectivity, 0, 1));
  const links = shuffled(all, rand).slice(0, keep);
  const neighbours: number[][] = Array.from({ length: villagers }, () => []);
  for (const [a, b] of links) {
    neighbours[a]!.push(b);
    neighbours[b]!.push(a);
  }

  const knows: boolean[][] = Array.from({ length: villagers }, () => Array<boolean>(recipes).fill(false));
  const ids = Array.from({ length: villagers }, (_, i) => i);
  for (let r = 0; r < recipes; r++) {
    for (const v of shuffled(ids, rand).slice(0, holders)) knows[v]![r] = true;
  }

  const countAlive = (): number => {
    let n = 0;
    for (let r = 0; r < recipes; r++) if (knows.some((k) => k[r])) n++;
    return n;
  };

  const alive = [countAlive()];
  for (let s = 0; s < seasons; s++) {
    // Newcomers replace some villagers and know nothing.
    for (let v = 0; v < villagers; v++) {
      if (rand() < turnover) knows[v] = Array<boolean>(recipes).fill(false);
    }
    // Everyone learns from linked neighbours (using last season's knowledge).
    const before = knows.map((k) => k.slice());
    for (let v = 0; v < villagers; v++) {
      for (let r = 0; r < recipes; r++) {
        if (before[v]![r]) continue;
        const taught = neighbours[v]!.some((n) => before[n]![r]);
        if (taught && rand() < learn) knows[v]![r] = true;
      }
    }
    alive.push(countAlive());
  }
  return { alive, links, knows };
}

/* ------------------------------------------------------------------ */
/* Chapter 4 — WORK: the pin factory                                   */
/* ------------------------------------------------------------------ */

export const PINS = {
  steps: 18,
  /** Smith: one man alone could barely make one pin a day. */
  alonePerDay: 1,
  team: 10,
  /** Smith: ten men splitting the work made some 48,000 a day. */
  teamPerDay: 48000,
} as const;

/** Pins per day. Split work needs the whole team: one missing person stops the line. */
export function pinsPerDay(present: number, split: boolean): number {
  if (!split) return present * PINS.alonePerDay;
  return present >= PINS.team ? PINS.teamPerDay : 0;
}

/** Share of the day ten specialists are busy, given how many pins the market wants. */
export function busyShare(pinsWantedPerDay: number): number {
  return clamp(pinsWantedPerDay / PINS.teamPerDay, 0, 1);
}

/* ------------------------------------------------------------------ */
/* Chapter 5 — COORDINATION: the cheat, the coin, the bank             */
/* ------------------------------------------------------------------ */

export const TRADE = {
  /** Each side's gain from an honest trade. */
  honest: 2,
  /** What a cheat grabs from one victim. */
  cheat: 3,
  /** What the victim loses. */
  victim: -1,
  /** How many people one villager's gossip reaches. */
  gossipReach: 150,
  seasons: 10,
  /** Sheriff: fine when caught, and how often cheats are caught. */
  fine: 5,
  caught: 0.8,
} as const;

/** What an honest villager earns over the seasons: 20. */
export function honestHaul(seasons: number = TRADE.seasons): number {
  return TRADE.honest * seasons;
}

/**
 * What a villager who cheats on every trade earns, season by season (cumulative).
 * Each victim tells everyone their gossip reaches. People who have heard refuse to trade.
 * With a sheriff, each attempt risks a fine.
 */
export function cheatHaulBySeason(townSize: number, sheriff = false, seasons: number = TRADE.seasons): number[] {
  const others = Math.max(1, townSize - 1);
  let heard = 0;
  let haul = 0;
  const out: number[] = [];
  for (let s = 0; s < seasons; s++) {
    const stillTrades = 1 - Math.min(1, heard / others);
    const perAttempt = sheriff ? TRADE.cheat - TRADE.caught * TRADE.fine : TRADE.cheat;
    haul += stillTrades * perAttempt;
    heard = Math.min(others, heard + stillTrades * TRADE.gossipReach);
    out.push(haul);
  }
  return out;
}

export function cheatHaul(townSize: number, sheriff = false, seasons: number = TRADE.seasons): number {
  const series = cheatHaulBySeason(townSize, sheriff, seasons);
  return series[series.length - 1]!;
}

export interface RingTrade {
  buyer: number;
  seller: number;
}

/**
 * `n` strangers in a ring. Each makes one thing and wants what the next one makes.
 * No two of them can swap directly. One coin, passed around once, clears every trade.
 */
export function coinRing(n: number): { directSwapPossible: boolean; coinsNeeded: number; trades: RingTrade[] } {
  const wants = (i: number): number => (i + 1) % n; // i wants what i+1 makes
  let directSwapPossible = false;
  for (let i = 0; i < n; i++) {
    const j = wants(i);
    if (wants(j) === i) directSwapPossible = true; // only true when n === 2
  }
  // The coin starts with villager 0 and moves to whoever sells.
  const trades: RingTrade[] = [];
  for (let step = 0; step < n; step++) trades.push({ buyer: step, seller: wants(step) });
  return { directSwapPossible, coinsNeeded: 1, trades };
}

export interface BankOptions {
  depositors?: number;
  /** Coins kept in the vault. The rest is lent out and can't be called back today. */
  vault?: number;
  /** Does the player get in line straight away? */
  playerJoins: boolean;
  /** Patch 1: someone refills the vault in a panic. */
  lender?: boolean;
  /** Patch 2: savers are guaranteed their coin. */
  insurance?: boolean;
}

export interface BankResult {
  /** Depositor ids in the order they reached the counter. 0 is the nervous one, 1 is the player. */
  queue: number[];
  paid: number[];
  unpaid: number[];
  failed: boolean;
  playerPaid: boolean;
  /** True if the player still has a coin at the end (paid out, or safe in a bank that survived). */
  playerKeepsCoin: boolean;
}

/**
 * A healthy bank and a rumour. Depositor 0 is nervous and always asks.
 * Everyone else (ids 2..n-1) joins once they see enough people in line:
 * depositor i joins when the line is at least i - 1 long. A ladder of nerves.
 */
export function bankRun(opts: BankOptions): BankResult {
  const { depositors = 20, vault = 2, playerJoins, lender = false, insurance = false } = opts;
  const PLAYER = 1;
  const queue: number[] = [0];
  if (playerJoins) queue.push(PLAYER);

  if (!insurance) {
    // With a lender, people calm down once a few have been paid in full.
    const calmAt = lender ? 5 : Infinity;
    let joined = true;
    while (joined && queue.length < calmAt) {
      joined = false;
      for (let i = 2; i < depositors; i++) {
        if (queue.includes(i)) continue;
        if (queue.length >= i - 1) {
          queue.push(i);
          joined = true;
          break;
        }
      }
    }
  }

  const canPay = lender ? queue.length : Math.min(vault, queue.length);
  const paid = queue.slice(0, canPay);
  const failed = queue.length > canPay;
  const everyone = Array.from({ length: depositors }, (_, i) => i);
  const unpaid = failed ? everyone.filter((i) => !paid.includes(i)) : [];
  const playerPaid = paid.includes(PLAYER);
  return { queue, paid, unpaid, failed, playerPaid, playerKeepsCoin: playerPaid || !failed };
}

/* ------------------------------------------------------------------ */
/* Chapter 6 — RULES AND POWER: the take and the pond                  */
/* ------------------------------------------------------------------ */

export const BANDIT = {
  startWealth: 100,
  years: 20,
  /** Share of what villagers keep that they plough back in. */
  reinvest: 0.1,
  /** How much villagers trust a ruler who can change his mind. */
  wordOnly: 0.6,
} as const;

export interface BanditResult {
  /** What the ruler collected over all the years. */
  haul: number;
  /** What the village is worth at the end. */
  villageWealth: number;
  haulByYear: number[];
  wealthByYear: number[];
}

/**
 * A bandit who stays. Each year villagers put in less effort the more he takes,
 * and less still if they don't trust him to stick to his take.
 */
export function banditRun(take: number, tiedHands = true, years: number = BANDIT.years): BanditResult {
  const t = clamp(take, 0, 1);
  const trust = tiedHands ? 1 : BANDIT.wordOnly;
  let wealth: number = BANDIT.startWealth;
  let haul = 0;
  const haulByYear: number[] = [];
  const wealthByYear: number[] = [wealth];
  for (let y = 0; y < years; y++) {
    const effort = (1 - t) * trust;
    const output = wealth * effort;
    const taken = t * output;
    const kept = output - taken;
    haul += taken;
    wealth += BANDIT.reinvest * kept;
    haulByYear.push(haul);
    wealthByYear.push(wealth);
  }
  return { haul, villageWealth: wealth, haulByYear, wealthByYear };
}

/** A bandit who rides in once, takes everything, and leaves. */
export function rovingRaid(): number {
  return BANDIT.startWealth;
}

export const POND = {
  capacity: 100,
  /** How fast fish breed. */
  regrowth: 0.5,
  boats: 10,
  /** The boat that gets greedy, and when. */
  greedyBoat: 7,
  greedySeason: 2, // zero-based: the third season
  maxSeasons: 12,
  /** The agreed limit per boat when the boats make rules. */
  agreedCatch: 1,
} as const;

export interface PondSeason {
  /** Fish in the pond at the start of the season. */
  stock: number;
  /** What each boat asked for. Index 0 is the player. 0 means the boat sat the season out. */
  asked: number[];
  /** What each boat actually landed. */
  landed: number[];
  /** Boats caught over the agreed catch this season (only with rules). */
  caught: number[];
  /** What happened to each caught boat: a warning, a fine, or a fine plus sitting out next season. */
  penalty: Array<'warning' | 'fine' | 'ban'>;
}

export interface PondResult {
  seasons: PondSeason[];
  /** Zero-based season in which the pond hit empty, or null. */
  collapsedAt: number | null;
  finalStock: number;
  /** Total fish landed by each boat. Index 0 is the player. */
  totals: number[];
}

/**
 * Ten boats, one pond. `playerCatch[s]` is what the player asks for in season s (1, 2 or 3);
 * the last entry repeats.
 *
 * Without rules, every other boat copies the greediest catch it saw last season,
 * and boat 7 gets greedy in the third season whatever happens.
 *
 * With rules, the boats agree a catch, watch each other, and punish in steps:
 * first time over the line is a warning (you land only the agreed catch),
 * second time is a fine (you land nothing), and after that you also sit out the next season.
 */
export function pondRun(playerCatch: readonly number[], rules: boolean): PondResult {
  let stock: number = POND.capacity;
  let greediestSeen = 1;
  const seasons: PondSeason[] = [];
  let collapsedAt: number | null = null;
  const offences = Array<number>(POND.boats).fill(0);
  const banned = new Set<number>();
  const totals = Array<number>(POND.boats).fill(0);

  for (let s = 0; s < POND.maxSeasons; s++) {
    const asked: number[] = [];
    for (let b = 0; b < POND.boats; b++) {
      let want: number;
      if (b === 0) want = clamp(Math.round(playerCatch[Math.min(s, playerCatch.length - 1)] ?? 1), 1, 3);
      else if (b === POND.greedyBoat && (rules ? s === POND.greedySeason : s >= POND.greedySeason)) want = 3;
      else want = rules ? POND.agreedCatch : greediestSeen;
      if (rules && banned.has(b)) want = 0;
      asked.push(want);
    }
    banned.clear();

    const caught: number[] = [];
    const penalty: Array<'warning' | 'fine' | 'ban'> = [];
    const allowed = asked.slice();
    if (rules) {
      asked.forEach((want, b) => {
        if (want <= POND.agreedCatch) return;
        offences[b]! += 1;
        caught.push(b);
        if (offences[b] === 1) {
          penalty.push('warning');
          allowed[b] = POND.agreedCatch;
        } else if (offences[b] === 2) {
          penalty.push('fine');
          allowed[b] = 0;
        } else {
          penalty.push('ban');
          allowed[b] = 0;
          banned.add(b);
        }
      });
    }

    const total = allowed.reduce((x, y) => x + y, 0);
    const scale = total > stock ? stock / total : 1;
    const landed = allowed.map((x) => x * scale);
    landed.forEach((x, b) => {
      totals[b]! += x;
    });
    seasons.push({ stock, asked, landed, caught, penalty });
    greediestSeen = Math.max(...asked);

    stock = Math.max(0, stock - total);
    if (stock <= 1e-9) {
      stock = 0;
      collapsedAt = s;
      break;
    }
    stock += POND.regrowth * stock * (1 - stock / POND.capacity);
  }
  return { seasons, collapsedAt, finalStock: stock, totals };
}

/**
 * The pond's tally line: what the player landed, and what the other nine boats
 * landed on average, both rounded to one decimal.
 */
export function pondTally(run: PondResult): { you: number; others: number } {
  const round1 = (x: number): number => Math.round(x * 10) / 10;
  const rest = run.totals.slice(1);
  const mean = rest.reduce((a, b) => a + b, 0) / Math.max(1, rest.length);
  return { you: round1(run.totals[0] ?? 0), others: round1(mean) };
}

/* ------------------------------------------------------------------ */
/* Chapter 7 — BELIEF: one villager stops going along                  */
/* ------------------------------------------------------------------ */

export type Village = 'ladder' | 'stuck';

/**
 * Each villager's private number: how many others must stop before I do.
 * The tapped villager gets 0. In the 'ladder' village the rest hold 1, 2, 3, ... n-1.
 * The 'stuck' village is identical except that the villager who needed 1 now needs 2.
 */
export function privateNumbers(n: number, tapped: number, village: Village, seed = 11): number[] {
  const rand = rng(seed);
  const others = shuffled(
    Array.from({ length: n }, (_, i) => i).filter((i) => i !== tapped),
    rand,
  );
  const out = Array<number>(n).fill(0);
  others.forEach((v, k) => {
    out[v] = k + 1;
  });
  if (village === 'stuck') {
    const first = others[0]!;
    out[first] = 2;
  }
  return out;
}

/** Waves of villagers who stop going along, starting from the tapped one. */
export function cascade(numbers: readonly number[], tapped: number): { waves: number[][]; total: number } {
  const stopped = new Set<number>([tapped]);
  const waves: number[][] = [];
  for (;;) {
    const wave: number[] = [];
    numbers.forEach((need, v) => {
      if (!stopped.has(v) && need <= stopped.size) wave.push(v);
    });
    if (wave.length === 0) break;
    wave.forEach((v) => stopped.add(v));
    waves.push(wave);
  }
  return { waves, total: stopped.size };
}

/* ------------------------------------------------------------------ */
/* Chapter 8 — PRESS PLAY: the switch and the slack                    */
/* ------------------------------------------------------------------ */

/** Xiaogang: the next harvest was roughly as big as the previous five put together. */
export const RULE_SWITCH = { collective: 1, familyPlots: 5 } as const;

export const SLACK_LEVELS = [
  { id: 'fat', spare: 0.8 },
  { id: 'some', spare: 0.4 },
  { id: 'thin', spare: 0.2 },
  { id: 'none', spare: 0 },
] as const;

export const WEB = {
  suppliers: 24,
  /** Seed chosen so the four slack levels tell a clean story; see the tests. */
  seed: 39,
  /** The supplier that has a bad day. */
  shockNode: 0,
} as const;

/** Price of a slice of toast. Spare capacity costs money. `spare` is the share of suppliers holding some. */
export function toastPrice(spare: number): number {
  return Math.round((1 + 0.5 * spare) * 100) / 100;
}

export interface WebResult {
  /** Suppliers that stopped, wave by wave. The first wave is the one that had the bad day. */
  waves: number[][];
  failed: number;
  /** Which suppliers hold spare capacity at this level. */
  hasSpare: boolean[];
  /** suppliersOf[i] lists who supplier i depends on. */
  suppliersOf: number[][];
}

/**
 * A ring of suppliers. Each one depends on the two before it.
 * `spare` is the share of suppliers holding spare stock (0 to 1).
 * When a supplier stops, anyone depending on it stops too, unless they hold spare.
 * Each supplier has a fixed private draw, so raising `spare` can only ever help.
 */
export function slackCascade(spare: number, seed: number = WEB.seed, shockNode: number = WEB.shockNode): WebResult {
  const n = WEB.suppliers;
  const rand = rng(seed);
  const draw = Array.from({ length: n }, () => rand());
  const hasSpare = draw.map((u) => u < spare);
  const suppliersOf = Array.from({ length: n }, (_, i) => [(i + n - 1) % n, (i + n - 2) % n]);
  const stopped = new Set<number>();
  const waves: number[][] = [];
  let wave = [shockNode];
  while (wave.length > 0) {
    waves.push(wave);
    wave.forEach((v) => stopped.add(v));
    wave = [];
    for (let v = 0; v < n; v++) {
      if (stopped.has(v) || hasSpare[v]) continue;
      if (suppliersOf[v]!.some((u) => stopped.has(u))) wave.push(v);
    }
  }
  return { waves, failed: stopped.size, hasSpare, suppliersOf };
}

/* ------------------------------------------------------------------ */
/* Chapter 9 — WHICH FLOOR IS IT ON?                                   */
/* ------------------------------------------------------------------ */

export interface FloorCard {
  id: string;
  /** Floors that count as right. The first one is the best answer. */
  accept: number[];
}

export const FLOOR_CARDS: readonly FloorCard[] = [
  { id: 'bitcoin', accept: [5] },
  { id: 'un', accept: [6] },
  { id: 'cancer_drug', accept: [3] },
  { id: 'trade', accept: [4, 6] },
  { id: 'religion', accept: [7] },
  { id: 'central_bank', accept: [6, 5] },
  { id: 'climate', accept: [1, 6] },
  { id: 'love', accept: [2, 7] },
] as const;

export function cardIsRight(cardId: string, floor: number): boolean {
  const card = FLOOR_CARDS.find((c) => c.id === cardId);
  return !!card && card.accept.includes(floor);
}

/* ================================================================== */
/* v2 — additions for the playable slice: chapter 0, floors 1 and 5    */
/*                                                                    */
/* Specified in docs/HANDOFF-v2.md. Nothing above this line changed,   */
/* so v1 plays exactly as before. New promises are tested in           */
/* kernel.v2.test.ts.                                                  */
/* ================================================================== */

/* -- Chapter 0 ------------------------------------------------------ */

/** What came out of the £3.94 toaster, and how long the home-made one ran (script 0.2, 0.3). */
export const TOASTER = { parts: 400, materials: 100, ranSeconds: 5 } as const;

/* -- Floor 1: the pile ---------------------------------------------- */

/** The five stops of the gas valve, from fully open to shut. */
export const GAS_STOPS = [1, 0.75, 0.5, 0.25, 0] as const;

/** The ten people this field feeds (script 2.1). */
export const HAMLET = 10;

/* -- The plate ------------------------------------------------------ */

/**
 * Extra helpings that later floors put on the plate, on top of food.
 * TOY NUMBERS, PROPOSED: the owner approves or changes these (HANDOFF-v2 §3.3, §10).
 */
export const PLATE_EXTRAS = {
  /** Coins let strangers trade: one helping once the ring of six has cleared. */
  money: 1,
  /** A standing bank has funded the toaster works: one helping while it stands. */
  bank: 1,
} as const;

export interface PlateInput {
  villagers: number;
  sacks: number;
  /** True once the coin has gone round the ring. */
  money?: boolean;
  /** True while the bank stands. */
  bank?: boolean;
}

/** THE PLATE: how well one villager lives, in helpings. 1 means exactly enough. */
export function plate(input: PlateInput): number {
  const { villagers, sacks, money = false, bank = false } = input;
  return foodPerHead(villagers, sacks) + (money ? PLATE_EXTRAS.money : 0) + (bank ? PLATE_EXTRAS.bank : 0);
}

/* -- The lines: shared helpers --------------------------------------- */

/**
 * A ring where everyone is linked to the `k` villagers on each side.
 * With k = 3 this is the ring knowledgeRun builds for chapter 3.
 */
export function ringLinks(n: number, k = 3): Array<[number, number]> {
  const reach = Math.min(Math.max(0, Math.floor(k)), Math.floor(n / 2));
  const links: Array<[number, number]> = [];
  for (let i = 0; i < n; i++) {
    for (let d = 1; d <= reach; d++) {
      // Directly opposite on an even ring: one link, not two.
      if (2 * d === n && i >= n / 2) continue;
      links.push([i, (i + d) % n]);
    }
  }
  return links;
}

/**
 * Something spreads along the lines, one hop at a time.
 * waves[0] is [start], waves[1] is everyone one line away, and so on.
 * Villagers no line can reach are in no wave.
 */
export function hopsFrom(n: number, links: ReadonlyArray<readonly [number, number]>, start: number): number[][] {
  const neighbours: number[][] = Array.from({ length: n }, () => []);
  for (const [a, b] of links) {
    neighbours[a]!.push(b);
    neighbours[b]!.push(a);
  }
  const seen = new Set<number>([start]);
  const waves: number[][] = [[start]];
  let frontier = [start];
  while (frontier.length > 0) {
    const next: number[] = [];
    for (const v of frontier) {
      for (const w of neighbours[v]!) {
        if (seen.has(w)) continue;
        seen.add(w);
        next.push(w);
      }
    }
    if (next.length > 0) waves.push(next.slice().sort((a, b) => a - b));
    frontier = next;
  }
  return waves;
}

/* -- Floor 5: the cheat, season by season ---------------------------- */

/** The town sizes on the town's edge. The first is the village. */
export const TOWN_SIZES = [30, 150, 1000, 10000, 1000000] as const;

export interface CheatSeason {
  /** 1 for the first season. */
  season: number;
  /** Share of the town still willing to trade with the cheat as the season starts. 1 is everyone. */
  willing: number;
  /** What the cheat gains this season (a loss, with the sheriff watching). */
  took: number;
  /** The cheat's haul so far, not rounded. Round it for display. */
  cheat: number;
  /** An honest villager's haul so far. */
  honest: number;
  /** How many of the others have heard by the end of the season. */
  heard: number;
  /** The same as a share of the town, 0 to 1. Draw this much of the town as having heard. */
  heardShare: number;
}

/**
 * cheatHaulBySeason with its workings shown, so the stage can draw who has heard.
 * The `cheat` column is exactly cheatHaulBySeason.
 */
export function cheatSeasons(townSize: number, sheriff = false, seasons: number = TRADE.seasons): CheatSeason[] {
  const others = Math.max(1, townSize - 1);
  let heard = 0;
  let haul = 0;
  const out: CheatSeason[] = [];
  for (let s = 0; s < seasons; s++) {
    const stillTrades = 1 - Math.min(1, heard / others);
    const perAttempt = sheriff ? TRADE.cheat - TRADE.caught * TRADE.fine : TRADE.cheat;
    haul += stillTrades * perAttempt;
    heard = Math.min(others, heard + stillTrades * TRADE.gossipReach);
    out.push({
      season: s + 1,
      willing: stillTrades,
      took: stillTrades * perAttempt,
      cheat: haul,
      honest: honestHaul(s + 1),
      heard,
      heardShare: heard / others,
    });
  }
  return out;
}

/** Does the cheat end up richer than an honest villager in a town this size? */
export function cheatBeatsHonest(townSize: number, sheriff = false, seasons: number = TRADE.seasons): boolean {
  return cheatHaul(townSize, sheriff, seasons) > honestHaul(seasons);
}

/** Share of a town that one person's gossip reaches. 1 in the village; a speck in a city. */
export function gossipReachShare(townSize: number): number {
  return Math.min(1, TRADE.gossipReach / Math.max(1, townSize - 1));
}

/* -- Floor 5: the ring of strangers ---------------------------------- */

export interface SwapAnswer {
  /** True only in a ring of two. */
  ok: boolean;
  /** Who says no, or -1. */
  refuser: number;
  /** The good they were offered (the number of the stranger who makes it). */
  offered: number;
  /** The good they want instead. */
  wants: number;
}

/**
 * Stranger `a` offers stranger `b` a swap. Each makes the good with their own number
 * and wants the next one's. Whoever says no says: "I don't want your [offered]. I want [wants]."
 */
export function ringSwap(n: number, a: number, b: number): SwapAnswer {
  const wants = (i: number): number => (i + 1) % n;
  if (wants(b) !== a) return { ok: false, refuser: b, offered: a, wants: wants(b) };
  if (wants(a) !== b) return { ok: false, refuser: a, offered: b, wants: wants(a) };
  return { ok: true, refuser: -1, offered: a, wants: wants(b) };
}

/** coinRing's six trades with the coin dropped on any stranger. It still comes home. */
export function coinRingFrom(n: number, start: number): RingTrade[] {
  const shift = ((Math.floor(start) % n) + n) % n;
  return coinRing(n).trades.map((t) => ({ buyer: (t.buyer + shift) % n, seller: (t.seller + shift) % n }));
}

/* -- Floor 5: the bank, with the player free to move ------------------ */

/** The bank of script 5.5: twenty coins left with the Trader, two kept in the vault, eighteen lent. */
export const BANK = { depositors: 20, vault: 2 } as const;

export interface BankPatches {
  depositors?: number;
  vault?: number;
  lender?: boolean;
  insurance?: boolean;
}

export interface BankLiveResult extends BankResult {
  /** The player's place in line, 1 for the front. null if they never joined. */
  playerPlace: number | null;
}

/**
 * bankRun, with the player able to get in line at any moment.
 * `joinsAt` is how long the line is when the player joins it: 1 is straight after the nervous one.
 * null means never. If the line never gets that long, the player never joins either.
 * bankRunJoiningAt(1) is bankRun({ playerJoins: true }); bankRunJoiningAt(null) is bankRun({ playerJoins: false }).
 */
export function bankRunJoiningAt(joinsAt: number | null, opts: BankPatches = {}): BankLiveResult {
  const { depositors = BANK.depositors, vault = BANK.vault, lender = false, insurance = false } = opts;
  const PLAYER = 1;
  const queue: number[] = [0];
  const calmAt = lender ? 5 : Infinity;
  const wantsIn = joinsAt !== null && joinsAt >= 1;

  let moved = true;
  while (moved) {
    moved = false;
    if (wantsIn && !queue.includes(PLAYER) && queue.length >= (joinsAt as number)) {
      queue.push(PLAYER);
      moved = true;
      continue;
    }
    if (insurance || queue.length >= calmAt) continue;
    for (let i = 2; i < depositors; i++) {
      if (queue.includes(i)) continue;
      if (queue.length >= i - 1) {
        queue.push(i);
        moved = true;
        break;
      }
    }
  }

  const canPay = lender ? queue.length : Math.min(vault, queue.length);
  const paid = queue.slice(0, canPay);
  const failed = queue.length > canPay;
  const everyone = Array.from({ length: depositors }, (_, i) => i);
  const unpaid = failed ? everyone.filter((i) => !paid.includes(i)) : [];
  const playerPaid = paid.includes(PLAYER);
  const at = queue.indexOf(PLAYER);
  return {
    queue,
    paid,
    unpaid,
    failed,
    playerPaid,
    playerKeepsCoin: playerPaid || !failed,
    playerPlace: at === -1 ? null : at + 1,
  };
}

/* -- Name it: the three stamps --------------------------------------- */

export type Stamp = 'limit' | 'invention' | 'dependency';

/**
 * Which things on the stage each stamp belongs on, floor by floor.
 * The names are stage object ids. Floor 5 is the designer's reading of script 5.3 to 5.8:
 * the owner confirms it (HANDOFF-v2 §10).
 */
export const STAMP_TARGETS: Readonly<Record<number, Readonly<Record<Stamp, readonly string[]>>>> = {
  1: { limit: ['post'], invention: ['works'], dependency: ['valve'] },
  5: { limit: ['reach'], invention: ['coin', 'bank'], dependency: ['promise'] },
};

export function stampIsRight(floor: number, stamp: Stamp, target: string): boolean {
  return STAMP_TARGETS[floor]?.[stamp].includes(target) ?? false;
}

/* -- Bets in the slice ------------------------------------------------ */

export type SliceBet = 'f1_work' | 'f1_gas' | 'f1_heat' | 'f5_gossip' | 'f5_town' | 'f5_coin';

/** The options on offer, in the order they are drawn. */
export const SLICE_BET_OPTIONS = {
  f1_work: ['twice', 'bit', 'none'],
  f1_gas: ['20', '10', '0'],
  f1_heat: ['30s', '3m', '25m'],
  f5_gossip: ['cheat', 'honest'],
  f5_town: ['cheat', 'honest'],
  f5_coin: ['6', '3', '1'],
} as const;

const HEAT_OPTION_SECONDS = { '30s': 30, '3m': 180, '25m': 1500 } as const;

/** The option the world will show to be right. Worked out from the rules above, never typed in. */
export function sliceBetAnswer(bet: SliceBet): string {
  switch (bet) {
    case 'f1_work': {
      // Work twice as hard on a field that is already at its limit.
      const limit = fieldLimit(false);
      const extra = harvest(2 * limit, limit) - harvest(limit, limit);
      return extra >= limit ? 'twice' : extra > 0 ? 'bit' : 'none';
    }
    case 'f1_gas':
      return String(fieldLimit(true, GAS_STOPS[GAS_STOPS.length - 1]));
    case 'f1_heat': {
      const need = crankMinutesForToast() * 60;
      let best: keyof typeof HEAT_OPTION_SECONDS = '30s';
      for (const key of SLICE_BET_OPTIONS.f1_heat) {
        if (Math.abs(Math.log(HEAT_OPTION_SECONDS[key] / need)) < Math.abs(Math.log(HEAT_OPTION_SECONDS[best] / need))) {
          best = key;
        }
      }
      return best;
    }
    case 'f5_gossip':
      return cheatBeatsHonest(TOWN_SIZES[0]) ? 'cheat' : 'honest';
    case 'f5_town':
      return cheatBeatsHonest(TOWN_SIZES[3]) ? 'cheat' : 'honest';
    case 'f5_coin':
      return String(coinRing(6).coinsNeeded);
  }
}
