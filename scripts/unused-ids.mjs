#!/usr/bin/env node
/**
 * Fails if any WordId used in src/ is missing from src/content/words.en.ts,
 * or if any WordId in src/content/words.en.ts is never referenced in src/.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wordsFile = resolve(root, 'src/content/words.en.ts');
const srcDir = resolve(root, 'src');

const wordsContent = readFileSync(wordsFile, 'utf8');
const declared = new Set();
for (const m of wordsContent.matchAll(/^\s{2}([a-z0-9_]+):/gm)) {
  declared.add(m[1]);
}

function collectFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...collectFiles(full));
    else if (extname(full) === '.ts' && full !== wordsFile && !full.endsWith('.test.ts')) {
      out.push(full);
    }
  }
  return out;
}

const files = collectFiles(srcDir);
const combined = files.map((f) => readFileSync(f, 'utf8')).join('\n');

// Literal quoted keys / words.xyz / prefix patterns in src/
const usedLiterals = new Set();
for (const m of combined.matchAll(/['"`]([a-z][a-z0-9_]+)['"`]/g)) {
  const token = m[1];
  if (declared.has(token)) usedLiterals.add(token);
}
for (const m of combined.matchAll(/\bwords\.([a-z0-9_]+)\b/g)) {
  const token = m[1];
  if (declared.has(token)) usedLiterals.add(token);
}

// Dynamic prefixes like `c4_step_${step}` or 'c4_step_' + n or `c9_big_f${f}`
const prefixes = new Set();
for (const m of combined.matchAll(/['"`]([a-z][a-z0-9_]+_)\$\{/g)) {
  prefixes.add(m[1]);
}
for (const m of combined.matchAll(/['"`]([a-z][a-z0-9_]+_)['"`]\s*\+/g)) {
  prefixes.add(m[1]);
}
// Special prefix patterns without trailing underscore (e.g. `c9_big_f${n}`)
for (const m of combined.matchAll(/`([a-z0-9_]+)\$\{/g)) {
  prefixes.add(m[1]);
}
// Also recognise bet option templates like `c1_work_o_${opt}` / `c1_work_r_${opt}`
const templatePatterns = [];
for (const m of combined.matchAll(/`([a-z0-9_]+)\$\{[^}]+\}([a-z0-9_]*)`/g)) {
  templatePatterns.push(new RegExp('^' + m[1] + '[a-z0-9_]+' + m[2] + '$'));
}

const unused = [];
for (const id of declared) {
  if (usedLiterals.has(id)) continue;
  let matched = false;
  for (const p of prefixes) {
    if (id.startsWith(p)) {
      matched = true;
      break;
    }
  }
  if (!matched) {
    for (const rx of templatePatterns) {
      if (rx.test(id)) {
        matched = true;
        break;
      }
    }
  }
  if (!matched) unused.push(id);
}

// Check for missing ids passed directly to say/ui helpers
const missing = [];
const callPattern = /\b(?:t|word|say\.(?:top|bottom|after|afterAppend)|ui\.(?:next|hold|toggle|btn)|textFromId)\(\s*['"]([a-z0-9_]+)['"]/g;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  for (const m of text.matchAll(callPattern)) {
    const id = m[1];
    if (!declared.has(id)) missing.push(`${file}: ${id}`);
  }
}

if (missing.length > 0) {
  console.error('Missing WordIds:\n' + missing.join('\n'));
  process.exit(1);
}
if (unused.length > 0) {
  console.error(`Unused WordIds (${unused.length}):\n` + unused.join('\n'));
  process.exit(1);
}

console.log(`All ${declared.size} WordIds are used and valid.`);
