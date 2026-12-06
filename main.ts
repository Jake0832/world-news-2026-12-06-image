// World-news-in-one-image entry (Node 22, standard library only).
// The image is the entry.png beside this file; the program copies it to
// /output/entry.png (or $MAKEFUN_OUTPUT_DIR when set, for local runs).
// The copy is byte-for-byte, so two runs always produce identical output.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const source = resolve(here, 'entry.png');
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const target = join(outDir, 'entry.png');

if (!existsSync(source)) {
  console.error(`main.ts: entry.png is missing next to main.ts (${source})`);
  process.exit(1);
}

const problems = checkPng(source);
if (problems.length > 0) {
  for (const p of problems) console.error(`main.ts: ${p}`);
  process.exit(1);
}

copyFileSync(source, target);
const copied = statSync(target).size;
if (copied !== statSync(source).size) {
  console.error(`main.ts: copy mismatch (${copied} vs ${statSync(source).size} bytes)`);
  process.exit(1);
}
console.log(`main.ts: wrote ${target} (${copied} bytes)`);

// A PNG's own limits for this competition: at most 1 MiB and 1024x1024.
// Reads only the header (signature + IHDR), nothing else.
function checkPng(path: string): string[] {
  const bad: string[] = [];
  const bytes = statSync(path).size;
  if (bytes > 1048576) bad.push(`entry.png is ${bytes} bytes, over the 1 MiB cap`);
  if (bytes < 8) {
    bad.push('entry.png is too short to be a PNG');
    return bad;
  }
  const head = readFileSync(path).subarray(0, 33);
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (!sig.every((v, i) => head[i] === v)) {
    bad.push('entry.png does not start with the PNG signature');
    return bad;
  }
  const chunk = head.subarray(12, 16).toString('ascii');
  if (chunk !== 'IHDR') {
    bad.push('entry.png has no IHDR chunk where the PNG header belongs');
    return bad;
  }
  const width = head.readUInt32BE(16);
  const height = head.readUInt32BE(20);
  if (width > 1024 || height > 1024) {
    bad.push(`entry.png is ${width}x${height} pixels, over the 1024x1024 cap`);
  }
  if (width < 1 || height < 1) bad.push(`entry.png is ${width}x${height} pixels, not a real image`);
  return bad;
}
