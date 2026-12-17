import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in')) || '';
const buf = readFileSync(inDir + '/' + name);

// Cleaned (space-stripped, upper-cased) bytes of the current line, first 34.
const cur = new Uint8Array(34);
const up = new Uint8Array(256);
for (let i = 0; i < 256; i++) up[i] = i >= 97 && i <= 122 ? i - 32 : i;
let out = Buffer.allocUnsafe(Math.max(4096, buf.length * 2));
let op = 0;
let len = 0; // cleaned length of current line

function emit() {
  if (op + 16 > out.length) {
    const bigger = Buffer.allocUnsafe(out.length * 2);
    out.copy(bigger);
    out = bigger;
  }
  const c0 = cur[0];
  const c1 = cur[1];
  if (len < 2 || c0 < 65 || c0 > 90 || c1 < 65 || c1 > 90) {
    out[op++] = 88; out[op++] = 88; out[op++] = 32;
    out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
    out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
    return;
  }
  out[op++] = c0; out[op++] = c1; out[op++] = 32;
  let valid = false;
  if (len >= 15 && len <= 34 && cur[2] >= 48 && cur[2] <= 57 && cur[3] >= 48 && cur[3] <= 57) {
    // Pattern check folded into mod 97 of chars 4..end then 0..3,
    // letters as two digits; a non-alphanumeric byte voids the line.
    let r = 0;
    let ok = true;
    for (let i = 4; i < len; i++) {
      const b = cur[i];
      if (b >= 48 && b <= 57) r = r * 10 + (b - 48);
      else if (b >= 65 && b <= 90) r = r * 100 + (b - 55);
      else { ok = false; break; }
      if (r > 10000000) r %= 97;
    }
    if (ok) {
      r = r * 100 + (c0 - 55);
      if (r > 10000000) r %= 97;
      r = r * 100 + (c1 - 55);
      if (r > 10000000) r %= 97;
      r = r * 100 + (cur[2] - 48) * 10 + (cur[3] - 48);
      valid = r % 97 === 1;
    }
  }
  if (valid) {
    out[op++] = 86; out[op++] = 65; out[op++] = 76; out[op++] = 73;
    out[op++] = 68; out[op++] = 10;
  } else {
    out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
    out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
  }
}

for (let i = 0; i < buf.length; i++) {
  const b = buf[i];
  if (b === 10) {
    emit();
    len = 0;
  } else if (b !== 32) {
    if (len < 34) cur[len] = up[b];
    len++;
  }
}

writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, op), { mode: 0o644 });
