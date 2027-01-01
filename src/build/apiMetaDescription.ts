import {fromMarkdown} from 'mdast-util-from-markdown';
import {toString} from 'mdast-util-to-string';

import type {APICategory} from './resolveOpenAPI';

const MAX_LENGTH = 160;

// Whitespace after `.`, `!`, or `?` (and any closing quotes or brackets), but not
// after an abbreviation. A dot inside a URL, path, or field name has no space after it.
const SENTENCE_BREAK_REGEX =
  /(?<=[.!?][)\]"'’”]*)(?<!\b(?:e\.g|i\.e|etc|vs)\.[)\]"'’”]*)\s+/i;

/**
 * Plain-text summary of the first paragraph of some Markdown, for `<meta>` tags. Keeps
 * as many whole sentences as fit in MAX_LENGTH, and always at least the first one.
 */
export function apiMetaDescription(markdown: string | undefined): string | undefined {
  const paragraph = fromMarkdown(markdown ?? '').children.find(
    node => node.type === 'paragraph'
  );
  const text = toString(paragraph).replace(/\s+/g, ' ').trim();
  if (!text) {
    return undefined;
  }

  const [first, ...rest] = text.split(SENTENCE_BREAK_REGEX);
  let description = first;
  for (const sentence of rest) {
    if (description.length + 1 + sentence.length > MAX_LENGTH) {
      break;
    }
    description += ` ${sentence}`;
  }

  // A paragraph that introduces a list ends in a colon, but the list isn't included.
  description = description.replace(/(?:,? including)?:$/, '');
  return /[.!?][)\]"'’”]*$/.test(description) ? description : `${description}.`;
}

/** Like `apiMetaDescription`, with context added to tag text that is only a stub. */
export function apiCategoryMetaDescription(
  category: Pick<APICategory, 'description' | 'tagDescription'>
): string | undefined {
  const description = apiMetaDescription(category.tagDescription);
  // Tag text that the page doesn't show is a stub, such as "Endpoints for teams".
  return description && !category.description
    ? `Sentry API reference. ${description}`
    : description;
}
