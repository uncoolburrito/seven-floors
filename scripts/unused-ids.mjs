#!/usr/bin/env node
/**
 * Fails if any WordId used in src/ is missing from src/content/words.en.ts,
 * or if any WordId in src/content/words.en.ts is never referenced in src/.
 *
 * Options, all optional. With none of them this script does exactly what it always did.
 *   --words <file>    the words file to check       (default src/content/words.en.ts)
 *   --src <dir>       the code that should use it   (default src)
 *   --exclude <dir>   a folder inside --src to leave out, e.g. src/v2 when checking v1
 *   --report-only     list unused ids but exit 0: for a words file whose beats are still being built
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = (name, fallback) => {
  const at = args.indexOf(name);
  return at >= 0 && args[at + 1] && !args[at + 1].startsWith('--') ? args[at + 1] : fallback;
};
const wordsRel = option('--words', 'src/content/words.en.ts');
const wordsFile = resolve(root, wordsRel);
const srcDir = resolve(root, option('--src', 'src'));
const excludeRel = option('--exclude', '');
const excludeDir = excludeRel ? resolve(root, excludeRel) : null;
const reportOnly = args.includes('--report-only');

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
    if (st.isDirectory()) {
      if (excludeDir && full === excludeDir) continue;
      out.push(...collectFiles(full));
    }
    else if (extname(full) === '.ts' && full !== wordsFile && !full.endsWith('.test.ts') && !/[\\/]content[\\/]words\.[a-z-]+\.ts$/.test(full)) {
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
if (unused.length > 0 && reportOnly) {
  console.log(`${wordsRel}: ${declared.size - unused.length} of ${declared.size} WordIds are used so far. Not yet used (${unused.length}):`);
  console.log(unused.join(' '));
  process.exit(0);
}
if (unused.length > 0) {
  console.error(`Unused WordIds (${unused.length}):\n` + unused.join('\n'));
  process.exit(1);
}

console.log(`All ${declared.size} WordIds are used and valid.`);
