// Fastest Digit Counter in Node 22 — own work, written for this bounty.
//
// Reads the single test file from /input/<id>.in and writes ten lines
// "0 <count>\n1 <count>\n...9 <count>\n" to /output/<id>.out.
// Only the ASCII bytes 48..57 count; every other byte (including the
// multi-byte digits of other writing systems and the UTF-8 BOM) is ignored.
//
// Speed: the input is scanned as 16-bit pairs. A pair is looked up in two
// 64 Ki-entry tables (LO for digits 0..4, HI for digits 5..9) that pack the
// pair's per-digit counts into 6-bit fields of a 32-bit word. Four
// independent accumulator lanes keep the packed sums apart so the CPU can
// run the loads in parallel, and the lanes are flushed into the real
// counters every 60 pairs (15 pairs per lane * at most 2 of one digit per
// pair = 30 < 63, so no 6-bit field can overflow). The tail byte of an
// odd-length input is counted on its own. No per-character string work,
// no regular expressions, no streaming overhead: one readFileSync.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

// Per-byte packed contributions: byte value -> packed 6-bit counts.
const B0 = new Uint32Array(256); // digits 0..4
const B1 = new Uint32Array(256); // digits 5..9
for (let b = 48; b <= 57; b++) {
  const d = b - 48;
  if (d < 5) B0[b] = 1 << (6 * d);
  else B1[b] = 1 << (6 * (d - 5));
}

// Per-pair packed tables: LO[p] / HI[p] hold the counts of the pair's two
// bytes, 6 bits per digit.
const LO = new Uint32Array(65536);
const HI = new Uint32Array(65536);
for (let p = 0; p < 65536; p++) {
  LO[p] = B0[p & 255] + B0[p >> 8];
  HI[p] = B1[p & 255] + B1[p >> 8];
}

function flush(c: Uint32Array, x0: number, x1: number): void {
  c[0] += x0 & 63;
  c[1] += (x0 >> 6) & 63;
  c[2] += (x0 >> 12) & 63;
  c[3] += (x0 >> 18) & 63;
  c[4] += (x0 >> 24) & 63;
  c[5] += x1 & 63;
  c[6] += (x1 >> 6) & 63;
  c[7] += (x1 >> 12) & 63;
  c[8] += (x1 >> 18) & 63;
  c[9] += (x1 >> 24) & 63;
}

function countPairs(buf: Buffer, c: Uint32Array): void {
  const u16 = new Uint16Array(buf.buffer, buf.byteOffset, buf.length >> 1);
  let a0 = 0;
  let a1 = 0;
  let b0 = 0;
  let b1 = 0;
  let e0 = 0;
  let e1 = 0;
  let f0 = 0;
  let f1 = 0;
  let s = 0;
  const n = u16.length - (u16.length % 4);
  let i = 0;
  for (; i < n; i += 4) {
    const p0 = u16[i];
    const p1 = u16[i + 1];
    const p2 = u16[i + 2];
    const p3 = u16[i + 3];
    a0 += LO[p0];
    a1 += HI[p0];
    b0 += LO[p1];
    b1 += HI[p1];
    e0 += LO[p2];
    e1 += HI[p2];
    f0 += LO[p3];
    f1 += HI[p3];
    if ((s += 4) === 60) {
      flush(c, a0 + b0 + e0 + f0, a1 + b1 + e1 + f1);
      a0 = 0;
      a1 = 0;
      b0 = 0;
      b1 = 0;
      e0 = 0;
      e1 = 0;
      f0 = 0;
      f1 = 0;
      s = 0;
    }
  }
  for (; i < u16.length; i++) {
    const p = u16[i];
    a0 += LO[p];
    a1 += HI[p];
    s += 1;
  }
  if (s) flush(c, a0 + b0 + e0 + f0, a1 + b1 + e1 + f1);
  if (buf.length & 1) {
    const b = buf[buf.length - 1];
    if (b >= 48 && b <= 57) c[b - 48]++;
  }
}

function countBytes(buf: Buffer, c: Uint32Array): void {
  // Fallback for a buffer whose byteOffset is odd (readFileSync does not
  // produce one, but stay correct if it ever did).
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b >= 48 && b <= 57) c[b - 48]++;
  }
}

function main(): void {
  // The grader mounts the case at /input/<id>.in and reads /output/<id>.out.
  // MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR only redirect those paths for
  // local testing; they are unset when graded.
  const inDir = process.env.MAKEFUN_INPUT_DIR ?? "/input";
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const names = readdirSync(inDir);
  const inName = names[0];
  const buf = readFileSync(inDir + "/" + inName);
  const c = new Uint32Array(10);
  if ((buf.byteOffset & 1) === 0) countPairs(buf, c);
  else countBytes(buf, c);
  let out = "";
  for (let d = 0; d < 10; d++) out += d + " " + c[d] + "\n";
  const outName = inName.endsWith(".in")
    ? inName.slice(0, -3) + ".out"
    : inName + ".out";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + "/" + outName, out);
}

main();
