import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import path from 'node:path';

import type {DocNode} from '../src/docTree';

// Commits listed here never count as a content update. `.git-blame-ignore-revs`
// holds formatting-only commits; `.last-updated-ignore-revs` holds bulk edits
// that touched many pages without changing what they say.
const IGNORE_REVS_FILES = ['.git-blame-ignore-revs', '.last-updated-ignore-revs'];
const CONTENT_FILE = /\.mdx?$/;

/** Reads commit SHAs from an ignore-revs file: one per line, `#` starts a comment. */
export function parseIgnoreRevs(text: string): Set<string> {
  return new Set(
    text
      .split('\n')
      .map(line => line.split('#')[0].trim())
      .filter(Boolean)
  );
}

/**
 * Maps each MDX/Markdown file in `git log --format=%x00%cI%x00%H --name-only`
 * output (newest commit first) to the ISO date of the newest commit that
 * touched it, skipping ignored commits. A file that only ignored commits
 * touched, such as one created by a bulk move, gets the newest of their dates.
 */
export function parseGitLog(log: string, ignoredRevs: Set<string>): Map<string, string> {
  const dates = new Map<string, string>();
  const ignoredDates = new Map<string, string>();
  let date: string | undefined;
  let ignored = false;
  for (const line of log.split('\n')) {
    if (line.startsWith('\0')) {
      const [, committedAt, sha] = line.split('\0');
      date = new Date(committedAt).toISOString();
      ignored = ignoredRevs.has(sha);
    } else if (date && CONTENT_FILE.test(line)) {
      const target = ignored ? ignoredDates : dates;
      if (!target.has(line)) {
        target.set(line, date);
      }
    }
  }
  for (const [file, ignoredDate] of ignoredDates) {
    if (!dates.has(file)) {
      dates.set(file, ignoredDate);
    }
  }
  return dates;
}

function git(root: string, args: string[]): string {
  return execFileSync('git', args, {
    cwd: root,
    encoding: 'utf8',
    env: {...process.env, GIT_TERMINAL_PROMPT: '0'},
    maxBuffer: 256 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 120_000,
  }).trim();
}

/**
 * Vercel's build checkout has no `origin` remote, so add one for the GitHub
 * repo that Vercel names in its system environment variables. The repo is
 * public, so fetching needs no credentials.
 */
function ensureOrigin(root: string): void {
  if (git(root, ['remote']).split('\n').includes('origin')) {
    return;
  }
  const {VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug} = process.env;
  if (!owner || !slug) {
    throw new Error('No origin remote and no Vercel repo to fetch history from');
  }
  git(root, ['remote', 'add', 'origin', `https://github.com/${owner}/${slug}.git`]);
}

function isShallow(root: string): boolean {
  return git(root, ['rev-parse', '--is-shallow-repository']) === 'true';
}

/**
 * Returns the date of the last content change for each MDX/Markdown file under
 * `dirs`, keyed by repo-relative path.
 *
 * Vercel clones only the last 10 commits. In a shallow clone, git reports every
 * file older than that as changed in the oldest cloned commit, so this first
 * fetches the full commit history without file contents. If full history is
 * still unavailable, it returns no dates rather than wrong ones.
 */
export function getLastModifiedDates(root: string, dirs: string[]): Map<string, string> {
  try {
    if (isShallow(root)) {
      ensureOrigin(root);
      // Fetch by commit, since the checked-out branch may not exist on origin.
      const head = git(root, ['rev-parse', 'HEAD']);
      git(root, [
        'fetch',
        '--unshallow',
        '--filter=blob:none',
        '--no-tags',
        'origin',
        head,
      ]);
    }
    if (isShallow(root)) {
      console.warn('⚠️ Git history is still shallow; skipping last updated dates.');
      return new Map();
    }
    const log = git(root, [
      'log',
      '--first-parent',
      '--no-renames',
      '--format=%x00%cI%x00%H',
      '--name-only',
      '--',
      ...dirs,
    ]);
    const ignoredRevs = new Set<string>();
    for (const file of IGNORE_REVS_FILES) {
      const filePath = path.join(root, file);
      if (existsSync(filePath)) {
        parseIgnoreRevs(readFileSync(filePath, 'utf8')).forEach(sha =>
          ignoredRevs.add(sha)
        );
      }
    }
    return parseGitLog(log, ignoredRevs);
  } catch (error) {
    console.warn('⚠️ Could not read git history; skipping last updated dates:', error);
    return new Map();
  }
}

/** Sets `lastModified` on every node whose source file has a date. */
export function addLastModified(node: DocNode, dates: Map<string, string>): void {
  const date = node.sourcePath ? dates.get(node.sourcePath) : undefined;
  if (date) {
    node.lastModified = date;
  }
  node.children.forEach(child => addLastModified(child, dates));
}
