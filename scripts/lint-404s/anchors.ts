import type {Root} from 'hast';
import {visit} from 'unist-util-visit';

/**
 * Collects every fragment a browser can scroll to on a page: element `id`s and
 * the `name` of `<a>` elements.
 */
export function collectAnchors(tree: Root): Set<string> {
  const anchors = new Set<string>();
  visit(tree, 'element', node => {
    const {id, name} = node.properties;
    if (typeof id === 'string' && id) {
      anchors.add(id);
    }
    if (node.tagName === 'a' && typeof name === 'string' && name) {
      anchors.add(name);
    }
  });
  return anchors;
}

/**
 * Returns the fragment a link points at, or null when the link has no fragment
 * to check. An empty fragment and `#top` scroll to the top of any page, and a
 * text fragment (`#:~:text=...`) matches page text instead of an id.
 */
export function getLinkAnchor(url: URL): string | null {
  let anchor = url.hash.slice(1).split(':~:')[0];
  try {
    anchor = decodeURIComponent(anchor);
  } catch {
    // Keep the raw fragment: browsers also try it as written.
  }
  return anchor === '' || anchor.toLowerCase() === 'top' ? null : anchor;
}
