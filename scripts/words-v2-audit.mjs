#!/usr/bin/env node
/**
 * Audits the v2 script against the v1 script, so nobody has to take "unchanged" on trust.
 *
 * Section 6.3 of docs/HANDOFF-v2.md has a table of every v2 line that is NOT word for word
 * a v1 line. This script checks that the table is true and complete:
 *
 *   - a v2 line that is not in the table must be identical to some v1 line;
 *   - "cut"     the v2 line is the named v1 line with words removed and none added;
 *   - "changed" the v2 line is a reworded version of the named v1 line (the owner reviews it);
 *   - "new"     the v2 line has no v1 source (the owner reviews it).
 *
 * Run:  node scripts/words-v2-audit.mjs          add --list to print the lines to review
 */
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => readFileSync(resolve(root, rel), 'utf8');

function loadWords(rel) {
  const out = new Map();
  for (const m of read(rel).matchAll(/^\s{2}([a-z0-9_]+): (".*"),$/gm)) out.set(m[1], JSON.parse(m[2]));
  return out;
}

const v1 = loadWords('src/content/words.en.ts');
const v2 = loadWords('src/v2/content/words.en.ts');

const doc = read('docs/HANDOFF-v2.md');
const start = doc.indexOf('<!-- MAP:START -->');
const end = doc.indexOf('<!-- MAP:END -->');
if (start < 0 || end < 0 || end < start) {
  console.error('Could not find the MAP:START / MAP:END markers in docs/HANDOFF-v2.md');
  process.exit(1);
}

const KINDS = ['cut', 'changed', 'new'];
const map = new Map();
const problems = [];
for (const raw of doc.slice(start, end).split('\n')) {
  const row = /^\| `([a-z0-9_]+)` \| (?:`([a-z0-9_]+)`|—) \| ([a-z]+) \|/.exec(raw.trim());
  if (!row) {
    if (/^\| `/.test(raw.trim())) problems.push(`Malformed table row: ${raw.trim()}`);
    continue;
  }
  const [, id, from, kind] = row;
  if (map.has(id)) problems.push(`Listed twice: ${id}`);
  if (!KINDS.includes(kind)) problems.push(`Unknown kind "${kind}" for ${id}`);
  map.set(id, { from: from ?? null, kind });
}

/** Lower-case words and numbers, with markup and punctuation dropped. */
const tokens = (s) => s.toLowerCase().replace(/[*"“”()]/g, ' ').match(/[a-z0-9£%'’\[\]{}]+/g) ?? [];

/** True if every word of `shorter` appears in `longer`, in order. */
function isCutOf(shorter, longer) {
  const have = tokens(longer);
  let at = 0;
  for (const word of tokens(shorter)) {
    at = have.indexOf(word, at) + 1;
    if (at === 0) return false;
  }
  return true;
}

const v1Texts = new Set(v1.values());
const counts = { same: 0, cut: 0, changed: 0, new: 0 };

for (const [id, text] of v2) {
  const row = map.get(id);
  if (!row) {
    if (v1Texts.has(text)) counts.same++;
    else problems.push(`${id} is not word for word a v1 line and is not in the table: ${JSON.stringify(text)}`);
    continue;
  }
  counts[row.kind]++;
  if (row.kind === 'new') {
    if (row.from) problems.push(`${id} is marked new but names a v1 line (${row.from})`);
    continue;
  }
  if (!row.from || !v1.has(row.from)) {
    problems.push(`${id} is marked ${row.kind} but its v1 line (${row.from ?? 'none'}) does not exist`);
    continue;
  }
  const source = v1.get(row.from);
  if (row.kind === 'cut') {
    if (source === text) problems.push(`${id} is marked cut but is identical to ${row.from}: take it out of the table`);
    else if (!isCutOf(text, source)) problems.push(`${id} is marked cut but adds or reorders words compared with ${row.from}`);
  }
  if (row.kind === 'changed' && source === text) {
    problems.push(`${id} is marked changed but is identical to ${row.from}: take it out of the table`);
  }
}
for (const id of map.keys()) {
  if (!v2.has(id)) problems.push(`The table lists ${id}, which is not in the v2 words`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  process.exit(1);
}

console.log(
  `v2 words: ${v2.size} strings. ${counts.same} word for word from v1, ${counts.cut} cut from a v1 line, ` +
    `${counts.changed} changed, ${counts.new} new.`,
);
if (process.argv.includes('--list')) {
  for (const kind of ['changed', 'new']) {
    console.log(`\n${kind.toUpperCase()}`);
    for (const [id, row] of map) {
      if (row.kind !== kind) continue;
      console.log(`  ${id}: ${v2.get(id)}`);
      if (row.from) console.log(`    was (${row.from}): ${v1.get(row.from)}`);
    }
  }
}
