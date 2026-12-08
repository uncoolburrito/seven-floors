/** Owner configuration and URL helpers for Seven Floors. */

export const LONG_READ_URL = '';

export const BASE_URL = import.meta.env.BASE_URL ?? '/world/';

export function appPath(subpath: '' | 'notes' | 'sketchbook', query = ''): string {
  const base = BASE_URL.endsWith('/') ? BASE_URL : `${BASE_URL}/`;
  const target = subpath === '' ? base : `${base}${subpath}/`;
  return query ? `${target}${query.startsWith('?') ? query : `?${query}`}` : target;
}

export type FloorNum = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const FLOOR_COLOURS: Record<FloorNum, string> = {
  1: '#D9A441', // ochre - Stuff
  2: '#E8735A', // coral - People
  3: '#F2C230', // yellow - Know-how
  4: '#4A90D9', // blue - Work
  5: '#4FA36B', // green - Coordination
  6: '#D9534F', // red - Rules & power
  7: '#8E6BBF', // violet - Belief
};

export const PAPER = '#FBF7EE';
export const INK = '#2B2B2B';
export const SOFT_INK = '#8A857B';

export type CastKey =
  | 'farmer'
  | 'midwife'
  | 'tinkerer'
  | 'pinmaker'
  | 'trader'
  | 'bandit'
  | 'sheriff'
  | 'storyteller';

export const CAST_FLOOR: Record<CastKey, FloorNum> = {
  farmer: 1,
  midwife: 2,
  tinkerer: 3,
  pinmaker: 4,
  trader: 5,
  bandit: 6,
  sheriff: 6,
  storyteller: 7,
};
