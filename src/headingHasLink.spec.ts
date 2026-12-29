import {evaluate} from '@mdx-js/mdx';
import {createElement} from 'react';
import * as runtime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import {describe, expect, test} from 'vitest';

import {headingHasLink} from './headingHasLink';
import rehypeSlug from './rehype-slug.js';

async function render(source: string): Promise<string> {
  const {default: Content} = await evaluate(source, {
    ...runtime,
    rehypePlugins: [
      rehypeSlug,
      [rehypeAutolinkHeadings, {behavior: 'wrap', test: node => !headingHasLink(node)}],
    ],
  });
  return renderToStaticMarkup(createElement(Content));
}

describe('headingHasLink', () => {
  test('wraps a heading without a link in its anchor', async () => {
    expect(await render('## Install `sentry`')).toBe(
      '<h2 id="install-sentry"><a href="#install-sentry">Install <code>sentry</code></a></h2>'
    );
  });

  test.each([
    ['the whole heading', '### [Issues](/product/issues/)', 'issues'],
    ['part of the heading', '### 1. [Issues](/product/issues/)', '1-issues'],
    ['formatted text', '### **[Issues](/product/issues/)**', 'issues'],
  ])('keeps only the original link when it is %s', async (_, source, id) => {
    const html = await render(source);

    expect(html).toContain(`<h3 id="${id}">`);
    expect(html.match(/<a /g)).toHaveLength(1);
    expect(html).toContain('<a href="/product/issues/">Issues</a>');
  });
});
