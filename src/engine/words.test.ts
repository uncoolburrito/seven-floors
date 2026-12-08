import { describe, expect, it } from 'vitest';
import { formatWhole, formatWord } from './words';

describe('words helper', () => {
  it('formats whole numbers with commas', () => {
    expect(formatWhole(999)).toBe('999');
    expect(formatWhole(48000)).toBe('48,000');
  });

  it('expands cast tokens and placeholders without leaving raw tokens', () => {
    const out = formatWord('c1_field_bottom');
    expect(out).toContain('the Farmer');
    expect(formatWord('c1_field_count', { sacks: 10, limit: 40 })).toBe('10 of 40 sacks');
  });
});
