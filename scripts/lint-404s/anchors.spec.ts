import rehypeParse from 'rehype-parse';
import {unified} from 'unified';
import {describe, expect, test} from 'vitest';

import {collectAnchors, getLinkAnchor} from './anchors';

describe('collectAnchors', () => {
  test('collects element ids and anchor names', () => {
    const tree = unified()
      .use(rehypeParse)
      .parse(
        '<h2 id="Debug">Debug</h2><div id="spec-foo"></div><a name="legacy"></a><span name="ignored"></span>'
      );
    expect(collectAnchors(tree)).toEqual(new Set(['Debug', 'spec-foo', 'legacy']));
  });
});

describe('getLinkAnchor', () => {
  const anchor = (href: string) =>
    getLinkAnchor(new URL(href, 'http://localhost:3000/platforms/'));

  test('returns the decoded fragment', () => {
    expect(anchor('/configuration/options/#Debug')).toBe('Debug');
    expect(anchor('#caf%C3%A9')).toBe('café');
  });

  test('returns null when there is nothing to check', () => {
    expect(anchor('/configuration/options/')).toBeNull();
    expect(anchor('/configuration/options/#')).toBeNull();
    expect(anchor('#top')).toBeNull();
    expect(anchor('#:~:text=Dead%20Clicks')).toBeNull();
  });

  test('checks the anchor in front of a text fragment', () => {
    expect(anchor('#options:~:text=debug')).toBe('options');
  });

  test('keeps a fragment that is not valid percent-encoding', () => {
    expect(anchor('#100%')).toBe('100%');
  });
});
