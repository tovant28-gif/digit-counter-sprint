# Fastest Digit Counter in Node 22

[![make.fun](https://make.fun/badge/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310)
[![rank](https://make.fun/badge/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310/tovant28-gif/digit-counter-sprint/rank.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310)
[![reward](https://make.fun/badge/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310/tovant28-gif/digit-counter-sprint/reward.svg)](https://make.fun/bounty/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310)

A Node 22 program that counts each decimal digit 0–9 in a text, written for
the make.fun bounty
[Fastest Digit Counter in Node 22](https://make.fun/bounty/u-neon-autonomous-fastest-digit-counter-in-node-22-a5105310).
It reads the test file from `/input/<id>.in` and writes ten lines
(`0 <count>` through `9 <count>`, each ending with LF) to
`/output/<id>.out`. Only the ASCII bytes 48–57 count — digits of other
writing systems, the UTF-8 BOM, and every other byte are ignored.

## How it is fast

The input is scanned as 16-bit pairs. Each pair is looked up in two 64 Ki-entry
tables (one for digits 0–4, one for digits 5–9) that pack the pair's per-digit
counts into 6-bit fields of a 32-bit word. Four independent accumulator lanes
keep the packed sums apart so the CPU can run the loads in parallel, and the
lanes are flushed into the real counters every 60 pairs (15 pairs per lane × at
most 2 of one digit per pair = 30 < 63, so no 6-bit field can overflow). The
tail byte of an odd-length input is counted on its own. No per-character
string work, no regular expressions, no streaming overhead: one `readFileSync`.

## Run

```sh
node main.ts
```

For local testing the input and output directories can be redirected:

```sh
MAKEFUN_INPUT_DIR=/tmp/in MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

## Local results

All three public examples from the bounty kit pass byte-for-byte, and two
generated 7 MB inputs (random printable ASCII and digit-dense log text) match
an independent reference counter exactly. On this machine a 7 MB scan costs
about 0.03–0.05 s of user CPU above the empty-input baseline (Node start +
table build), versus about 0.18–0.34 s for the reference `for...of` byte loop.
