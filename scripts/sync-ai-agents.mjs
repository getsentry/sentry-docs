#!/usr/bin/env node
/**
 * Syncs a snapshot of the ai-robots-txt list
 * (https://github.com/ai-robots-txt/ai.robots.txt, MIT) into
 * src/data/ai-robots-txt.json: each user agent name and what upstream says it
 * does.
 *
 * Nothing reads the snapshot at runtime. It exists so the weekly sync PR shows
 * which names were added upstream, for a reviewer to decide whether any belong
 * in MARKDOWN_AGENTS in src/lib/trafficClassification.ts. The list is opt-in:
 * a new upstream name never changes routing on its own.
 *
 * Usage: node scripts/sync-ai-agents.mjs
 */

import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const SOURCE_URL =
  'https://raw.githubusercontent.com/ai-robots-txt/ai.robots.txt/main/robots.json';
const OUTPUT_PATH = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'src',
  'data',
  'ai-robots-txt.json'
);

const response = await fetch(SOURCE_URL);
if (!response.ok) {
  throw new Error(`Failed to fetch ${SOURCE_URL}: ${response.status}`);
}
const robots = await response.json();

const names = Object.keys(robots)
  // Keys starting with `__` are robots.txt directives, not user agents.
  .filter(name => !name.startsWith('__'))
  .sort((a, b) => a.localeCompare(b, 'en', {sensitivity: 'base'}));

if (names.length === 0) {
  throw new Error('Upstream list is empty; refusing to overwrite the local copy.');
}

const output = {
  source: 'https://github.com/ai-robots-txt/ai.robots.txt/blob/main/robots.json',
  userAgents: Object.fromEntries(names.map(name => [name, robots[name].function ?? ''])),
};
await writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2) + '\n');
console.log(`Wrote ${names.length} user agents to ${OUTPUT_PATH}`);
