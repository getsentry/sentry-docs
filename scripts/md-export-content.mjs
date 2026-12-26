import {select, selectAll} from 'hast-util-select';
import {toString} from 'hast-util-to-string';

/**
 * Use the SDK's visible H1 for Markdown, while other pages retain their HTML title.
 * Pages that show an "On this page" sidebar in the browser also get a table of
 * contents right before the main content.
 */
export function selectMarkdownContent(tree) {
  const selected = selectAll(
    'head > title, head > link[rel="canonical"], hgroup > h1 > span[data-md-heading], div#main',
    tree
  );
  const sdkHeading = selected.find(node => node.tagName === 'span');
  const toc = select('.has-toc', tree) ? buildTableOfContents(tree) : null;
  return selected
    .filter(node => !sdkHeading || node.tagName !== 'title')
    .map(node => (node === sdkHeading ? {...node, tagName: 'title'} : node))
    .flatMap(node => (toc && node.properties?.id === 'main' ? [toc, node] : [node]));
}

/**
 * The browser renders the "On this page" sidebar on the client from the H2 and H3
 * headings in `div#main`, so it is not in the static HTML. Build the same list here.
 */
function buildTableOfContents(tree) {
  const main = select('div#main', tree);
  if (!main) {
    return null;
  }

  const items = [];
  let lastH2Item = null;
  for (const heading of visibleHeadings(main)) {
    const title = toString(heading).trim();
    if (!heading.properties.id || !title) {
      continue;
    }
    const item = element('li', {}, [
      element('a', {href: `#${heading.properties.id}`}, [{type: 'text', value: title}]),
    ]);
    if (heading.tagName === 'h2') {
      items.push(item);
      lastH2Item = item;
    } else if (lastH2Item) {
      let sublist = lastH2Item.children.find(child => child.tagName === 'ul');
      if (!sublist) {
        sublist = element('ul', {}, []);
        lastH2Item.children.push(sublist);
      }
      sublist.children.push(item);
    } else {
      items.push(item);
    }
  }

  if (items.length === 0) {
    return null;
  }
  return element('nav', {}, [
    element('p', {}, [element('strong', {}, [{type: 'text', value: 'On this page'}])]),
    element('ul', {}, items),
  ]);
}

function* visibleHeadings(node) {
  for (const child of node.children ?? []) {
    if (child.type !== 'element' || child.properties?.hidden) {
      continue;
    }
    if (child.tagName === 'h2' || child.tagName === 'h3') {
      yield child;
    } else {
      yield* visibleHeadings(child);
    }
  }
}

function element(tagName, properties, children) {
  return {type: 'element', tagName, properties, children};
}
