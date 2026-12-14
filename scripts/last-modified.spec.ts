import {execFileSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';

import {afterEach, describe, expect, it, vi} from 'vitest';

import type {DocNode} from '../src/docTree';
import {
  addLastModified,
  getLastModifiedDates,
  parseGitLog,
  parseIgnoreRevs,
} from './last-modified';

const commitHeader = (date: string, sha: string) => `\0${date}\0${sha}`;

describe('parseIgnoreRevs', () => {
  it('reads SHAs and drops comments and blank lines', () => {
    const revs = parseIgnoreRevs('# header\n\naaa # bulk edit\nbbb\n');
    expect([...revs]).toEqual(['aaa', 'bbb']);
  });
});

describe('parseGitLog', () => {
  it('uses the newest commit that touched each MDX or Markdown file', () => {
    const log = [
      commitHeader('2026-03-02T10:00:00-08:00', 'c2'),
      '',
      'docs/a.mdx',
      'docs/img.png',
      commitHeader('2026-03-01T10:00:00-08:00', 'c1'),
      '',
      'docs/a.mdx',
      'docs/b.md',
    ].join('\n');

    expect(Object.fromEntries(parseGitLog(log, new Set()))).toEqual({
      'docs/a.mdx': '2026-03-02T18:00:00.000Z',
      'docs/b.md': '2026-03-01T18:00:00.000Z',
    });
  });

  it('skips ignored commits, but still dates files only they touched', () => {
    const log = [
      commitHeader('2026-03-03T00:00:00Z', 'bulk'),
      '',
      'docs/a.mdx',
      'docs/moved.mdx',
      commitHeader('2026-03-01T00:00:00Z', 'c1'),
      '',
      'docs/a.mdx',
    ].join('\n');

    expect(Object.fromEntries(parseGitLog(log, new Set(['bulk'])))).toEqual({
      'docs/a.mdx': '2026-03-01T00:00:00.000Z',
      'docs/moved.mdx': '2026-03-03T00:00:00.000Z',
    });
  });
});

describe('addLastModified', () => {
  it('sets dates on nodes whose source file has one', () => {
    const node = (sourcePath?: string, children: DocNode[] = []): DocNode => ({
      children,
      frontmatter: {slug: '', title: ''},
      missing: false,
      path: '',
      slug: '',
      sourcePath,
    });
    const child = node('docs/a.mdx');
    const synthetic = node(undefined);
    const root = node('', [child, synthetic]);

    addLastModified(root, new Map([['docs/a.mdx', '2026-03-01T00:00:00.000Z']]));

    expect(child.lastModified).toBe('2026-03-01T00:00:00.000Z');
    expect(root.lastModified).toBeUndefined();
    expect(synthetic.lastModified).toBeUndefined();
  });
});

describe('getLastModifiedDates', () => {
  const dirs: string[] = [];
  const tempDir = () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'last-modified-'));
    dirs.push(dir);
    return dir;
  };
  const git = (cwd: string, args: string[], date?: string) =>
    execFileSync(
      'git',
      ['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args],
      {
        cwd,
        env: {
          ...process.env,
          ...(date && {GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date}),
        },
        stdio: 'ignore',
      }
    );
  const commit = (repo: string, file: string, date: string) => {
    mkdirSync(path.dirname(path.join(repo, file)), {recursive: true});
    writeFileSync(path.join(repo, file), date);
    git(repo, ['add', '.']);
    git(repo, ['commit', '-q', '-m', file], date);
  };
  const createRepo = () => {
    const repo = tempDir();
    git(repo, ['init', '-q']);
    commit(repo, 'docs/a.mdx', '2026-01-01T00:00:00Z');
    commit(repo, 'docs/b.mdx', '2026-02-01T00:00:00Z');
    commit(repo, 'README.md', '2026-03-01T00:00:00Z');
    return repo;
  };

  afterEach(() => {
    dirs.splice(0).forEach(dir => rmSync(dir, {recursive: true, force: true}));
    vi.restoreAllMocks();
  });

  it('reads dates from full history', () => {
    const repo = createRepo();

    expect(Object.fromEntries(getLastModifiedDates(repo, ['docs']))).toEqual({
      'docs/a.mdx': '2026-01-01T00:00:00.000Z',
      'docs/b.mdx': '2026-02-01T00:00:00.000Z',
    });
  });

  it('returns no dates when a shallow clone cannot fetch its history', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const repo = createRepo();
    const clone = path.join(tempDir(), 'clone');
    execFileSync('git', ['clone', '-q', '--depth=1', `file://${repo}`, clone]);
    git(clone, ['remote', 'remove', 'origin']);

    expect(getLastModifiedDates(clone, ['docs']).size).toBe(0);
  });
});
