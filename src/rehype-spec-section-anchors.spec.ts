import {evaluate} from '@mdx-js/mdx';
import {createElement} from 'react';
import * as runtime from 'react/jsx-runtime';
import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, test} from 'vitest';

import {SpecSection} from './components/specSection';
import rehypeSlug from './rehype-slug.js';
import rehypeSpecSectionAnchors from './rehype-spec-section-anchors';

async function renderedIds(source: string): Promise<string[]> {
  const {default: Content} = await evaluate(source, {
    ...runtime,
    rehypePlugins: [rehypeSlug, rehypeSpecSectionAnchors],
  });
  const html = renderToStaticMarkup(createElement(Content, {components: {SpecSection}}));
  return [...html.matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
}

function section(id: string, heading: string): string {
  return `<SpecSection id="${id}" status="stable" since="1.0.0">

## ${heading}

Text.

</SpecSection>`;
}

describe('rehypeSpecSectionAnchors', () => {
  test('gives the section its id when no other element on the page uses it', async () => {
    const ids = await renderedIds(
      section('trace-propagation-targets', '`tracePropagationTargets`')
    );

    expect(ids).toEqual([
      'spec-trace-propagation-targets',
      'trace-propagation-targets',
      'tracepropagationtargets',
    ]);
  });

  test('leaves the id to the element that already uses it on the page', async () => {
    const ids = await renderedIds(
      [
        '## V1 Envelope',
        section('v1-envelope', 'Format'),
        section('v2-envelope', 'Format'),
        '## V2 Envelope',
        section('sessions', 'Sessions'),
        '<div id="hooks" />',
        section('hooks', 'Callbacks'),
      ].join('\n\n')
    );

    expect(ids).toEqual([
      'v1-envelope',
      'spec-v1-envelope',
      'format',
      'spec-v2-envelope',
      'format-1',
      'v2-envelope',
      'spec-sessions',
      'sessions',
      'hooks',
      'spec-hooks',
      'callbacks',
    ]);
  });
});
