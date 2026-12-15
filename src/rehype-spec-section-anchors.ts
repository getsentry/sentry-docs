import type {Root} from 'hast';
import type {Plugin} from 'unified';
import {visit} from 'unist-util-visit';

/**
 * Part of the MDX cache key of every page with a SpecSection (see `mdx.ts`).
 * Change it whenever this plugin's output changes, or CI and Vercel builds keep
 * serving those pages as the previous version compiled them.
 */
export const SPEC_SECTION_ANCHORS_CACHE_VERSION = 'spec-section-anchors-1';

type JsxAttribute = {name?: string; type: string; value?: unknown};
type JsxElement = {name: string | null; attributes?: JsxAttribute[]};

function stringAttribute(node: JsxElement, name: string): string | undefined {
  const attribute = node.attributes?.find(
    a => a.type === 'mdxJsxAttribute' && a.name === name
  );
  return typeof attribute?.value === 'string' ? attribute.value : undefined;
}

/**
 * `<SpecSection id="foo">` renders `<section id="spec-foo">`, so a link to
 * `#foo` only lands on the section when its heading's slug is also `foo`.
 *
 * This passes `anchorId="foo"` to every SpecSection whose `foo` no other
 * element on the page uses, and SpecSection puts it on the heading's wrapper.
 * It has to run after rehype-slug, so that it sees every heading id.
 */
const rehypeSpecSectionAnchors: Plugin<void[], Root> = function () {
  return tree => {
    const usedIds = new Set<string>();
    const sections: {id: string; node: JsxElement}[] = [];

    visit(tree, node => {
      if (node.type === 'element') {
        const id = node.properties?.id;
        if (typeof id === 'string') {
          usedIds.add(id);
        }
        return;
      }
      if (node.type !== 'mdxJsxFlowElement' && node.type !== 'mdxJsxTextElement') {
        return;
      }
      const jsx = node as JsxElement;
      const id = stringAttribute(jsx, 'id');
      if (id === undefined) {
        return;
      }
      if (jsx.name === 'SpecSection') {
        usedIds.add(`spec-${id}`);
        sections.push({id, node: jsx});
      } else {
        usedIds.add(id);
      }
    });

    for (const {id, node} of sections) {
      if (usedIds.has(id)) {
        continue;
      }
      usedIds.add(id);
      node.attributes?.push({type: 'mdxJsxAttribute', name: 'anchorId', value: id});
    }
  };
};

export default rehypeSpecSectionAnchors;
