import {ReactElement} from 'react';
import {DocNode} from 'sentry-docs/docTree';
import {describe, expect, it, vi} from 'vitest';

import {PlatformLink} from './platformLink';

// The real module imports `server-only`, which throws outside of server components.
vi.mock('sentry-docs/serverContext', () => ({
  serverContext: () => ({
    path: ['platforms', 'javascript', 'guides', 'react'],
    rootNode,
  }),
}));

const createNode = (path: string, children: DocNode[] = []): DocNode => ({
  path,
  slug: path.split('/').pop()!,
  frontmatter: {title: path, slug: path},
  missing: false,
  children,
});

const rootNode = createNode('', [
  createNode('platforms', [
    createNode('platforms/javascript', [
      createNode('platforms/javascript/session-replay'),
      createNode('platforms/javascript/tunneling'),
      createNode('platforms/javascript/guides', [
        createNode('platforms/javascript/guides/react', [
          createNode('platforms/javascript/guides/react/session-replay'),
        ]),
      ]),
    ]),
  ]),
]);

const getHref = (to: string) => {
  const link = PlatformLink({children: 'Link', to, fallbackPlatform: 'javascript'});
  return (link as ReactElement<{href: string}>).props.href;
};

describe('PlatformLink with fallbackPlatform', () => {
  it('stays in the guide when the page of a heading link exists there', () => {
    expect(getHref('/session-replay/#canvas')).toBe(
      '/platforms/javascript/guides/react/session-replay/#canvas'
    );
  });

  it('uses the fallback platform when the page of a heading link is missing', () => {
    expect(getHref('/tunneling/#setup')).toBe('/platforms/javascript/tunneling/#setup');
  });
});
