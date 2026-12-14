import type {MetadataRoute} from 'next';
import {canonicalPath, isExternalCanonical} from 'sentry-docs/canonical';
import {DEVELOP_DOCS_INDEXABLE_ROOTS} from 'sentry-docs/developDocsConfig';
import {DOCS_ORIGIN, isDeveloperDocs} from 'sentry-docs/docsSite.mjs';
import {type DocNode, getDocsRootNode} from 'sentry-docs/docTree';

type SitemapPage = {path: string; lastModified?: string};

/**
 * Recursively extracts all pages (path and last modified date) from a DocNode
 * tree, excluding synthetic nodes (nodes with missing: true).
 */
function extractPagesFromDocTree(node: DocNode): SitemapPage[] {
  const pages: SitemapPage[] = [];

  // Add current node's path (skip root, empty paths, synthetic nodes, and pages
  // whose canonical points to another site)
  if (
    node.path &&
    node.path !== '/' &&
    !node.missing &&
    !isExternalCanonical(node.frontmatter.customCanonicalTag)
  ) {
    pages.push({path: node.path, lastModified: node.lastModified});
  }

  // Recursively collect pages from children
  for (const child of node.children) {
    pages.push(...extractPagesFromDocTree(child));
  }

  return pages;
}

/**
 * For develop docs, returns only the section root paths (e.g., 'getting-started',
 * 'backend') that should remain indexable. Deep pages are excluded from the
 * sitemap to match the noindex meta tag strategy.
 */
function filterDevelopDocsPages(pages: SitemapPage[]): SitemapPage[] {
  return pages.filter(({path}) => {
    // Section root pages have no slashes (single segment like 'getting-started')
    return !path.includes('/') && DEVELOP_DOCS_INDEXABLE_ROOTS.has(path);
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rootNode = await getDocsRootNode();
  let pages = extractPagesFromDocTree(rootNode);
  if (isDeveloperDocs) {
    pages = filterDevelopDocsPages(pages);
  }
  return docsToSitemap(pages, DOCS_ORIGIN);
}

function docsToSitemap(pages: SitemapPage[], baseUrl: string): MetadataRoute.Sitemap {
  const toSitemapEntry = ({path, lastModified}: SitemapPage) => ({
    url: `${baseUrl}${canonicalPath(path)}`,
    lastModified,
  });
  return [{path: ''}, ...pages].map(toSitemapEntry);
}
