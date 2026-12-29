import type {Element} from 'hast';
import {EXIT, visit} from 'unist-util-visit';

/** Whether a heading contains a link, so wrapping it in an anchor would nest two links. */
export function headingHasLink(heading: Element): boolean {
  let hasLink = false;
  visit(heading, 'element', node => {
    if (node.tagName === 'a') {
      hasLink = true;
      return EXIT;
    }
    return undefined;
  });
  return hasLink;
}
