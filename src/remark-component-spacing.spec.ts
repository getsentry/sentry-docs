import {evaluate} from '@mdx-js/mdx';
import {createElement} from 'react';
import * as runtime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import rehypePresetMinify from 'rehype-preset-minify';
import {describe, expect, it} from 'vitest';

import {IncludedReplays} from './components/includedReplays';
import remarkComponentSpacing from './remark-component-spacing';

async function render(source: string) {
  const {default: Content} = await evaluate(source, {
    ...runtime,
    remarkPlugins: [remarkComponentSpacing],
    rehypePlugins: [rehypePresetMinify],
  });
  return renderToStaticMarkup(createElement(Content, {components: {IncludedReplays}}));
}

describe('remarkComponentSpacing', () => {
  it('keeps the space after an inline component when the page is minified', async () => {
    expect(await render('Only its <IncludedReplays /> included replays.')).toMatch(
      /its \d+\u00A0included replays/
    );
    expect(await render('- <IncludedReplays /> replays\n- 1 monitor')).toMatch(
      /<li>\d+\u00A0replays/
    );
  });
});
