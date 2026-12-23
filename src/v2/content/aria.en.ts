/** Screen-reader descriptions for v2 stages and live targets (HANDOFF-v2 §4.8, §5.8). */

export const v2AriaStage: Record<string, string> = {
  s1_tap: 'A bare plot with a floor foundation and a sketched block waiting beside it.',
  s2_bet: 'A pile of forty sacks beside its measuring post with three bet flags at 20, 10, and 0.',
  s3_hold: 'A field beside its measuring post and a pile of ten sacks ready to be refilled.',
  sketchbook: 'Interactive sketchbook showing the three ring states and all five gestures on bare shapes.',
};

export const v2AriaTarget: Record<string, string> = {
  s1_block: 'floor block',
  s2_flag_20: '20 sacks',
  s2_flag_10: '10 sacks',
  s2_flag_0: '0 sacks',
  s3_field: 'the field',
  sb_pulse: 'pulsing ring sample',
  sb_idle: 'idle ring sample',
  sb_group_a: 'choice option A',
  sb_group_b: 'choice option B',
  sb_group_c: 'choice option C',
  sb_tap: 'tap square',
  sb_hold: 'hold bar',
  sb_drag: 'draggable token',
  sb_drop: 'drop target',
  sb_turn: 'turn dial',
  sb_crank: 'crank handle',
  building: 'the building',
};
