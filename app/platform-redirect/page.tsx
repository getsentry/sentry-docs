import {Metadata} from 'next';
import {redirect} from 'next/navigation';
import {Alert} from 'sentry-docs/components/alert';
import {DocPage} from 'sentry-docs/components/docPage';
import {PlatformIcon} from 'sentry-docs/components/platformIcon';
import {SmartLink} from 'sentry-docs/components/smartLink';
import {extractPlatforms, getDocsRootNode} from 'sentry-docs/docTree';
import {setServerContext} from 'sentry-docs/serverContext';

import {
  findPlatformPage,
  landingPageFallbackGuide,
  platformUrlFor,
  sanitizeNext,
} from './utils';

export const metadata: Metadata = {
  robots: 'noindex',
  title: 'Platform Specific Content',
  description:
    'The page you are looking for is customized for each platform. Select your platform below and we’ll direct you to the most specific documentation on it.',
};

export default async function Page(props: {
  searchParams: Promise<{[key: string]: string | string[] | undefined}>;
}) {
  const searchParams = await props.searchParams;

  let next = searchParams.next || '';
  const platform = searchParams.platform;

  if (Array.isArray(next)) {
    next = next[0];
  }

  const sanitized = sanitizeNext(next);
  const {pathname} = sanitized;
  const isTracingAutomatedInstrumentation =
    pathname.replace(/\/$/, '') === '/tracing/instrumentation/automatic-instrumentation';
  const rootNode = await getDocsRootNode();
  const defaultTitle = 'Platform Specific Content';
  let description = '';
  const platformInfo =
    "The page you are looking for is customized for each platform. Select your platform below and we'll direct you to the most specific documentation on it.";
  let title = defaultTitle;

  // Build a list of platforms or guides that have the content for the `next` path
  type PlatformOrGuide = {
    icon: string;
    key: string;
    /** Where this platform has the page, which can differ from the requested path */
    pathname: string;
    title: string;
    url: string;
    parentPlatform?: string;
    shouldBeNested?: boolean;
  };

  const platformOrGuideList: PlatformOrGuide[] = [];

  for (const platformEntry of extractPlatforms(rootNode)) {
    // Check if the main platform path has the content
    const mainPlatformPage = findPlatformPage(rootNode, [platformEntry.key], pathname);
    const mainPlatformNode = mainPlatformPage?.node;

    // Extract title and description from the first valid node we find
    if (mainPlatformNode && title === defaultTitle && pathname.length > 0) {
      title = mainPlatformNode.frontmatter.title ?? title;
      description = mainPlatformNode.frontmatter.description || '';
    }

    // Check which guides have the content
    const supportedGuides: Array<
      (typeof platformEntry.guides)[number] & {pathname: string}
    > = [];
    if (platformEntry.guides) {
      for (const guide of platformEntry.guides) {
        const guidePage = findPlatformPage(
          rootNode,
          [platformEntry.key, 'guides', guide.name],
          pathname
        );

        if (guidePage) {
          const guideNode = guidePage.node;
          supportedGuides.push({...guide, pathname: guidePage.pathname});

          // Extract title and description if we haven't yet
          if (title === defaultTitle && pathname.length > 0) {
            title = guideNode.frontmatter.title ?? title;
            description = guideNode.frontmatter.description || '';
          }
        }
      }
    }

    // Check notSupported list to filter out unsupported guides (for platforms like JavaScript)
    let filteredGuides = supportedGuides;
    if (mainPlatformNode?.frontmatter.notSupported && supportedGuides.length > 0) {
      const notSupported = mainPlatformNode.frontmatter.notSupported;
      filteredGuides = supportedGuides.filter(
        guide => !notSupported.includes(`${platformEntry.key}.${guide.name}`)
      );
    }

    // Include platform if main path exists OR if any guides exist
    if (mainPlatformNode || filteredGuides.length > 0) {
      // Add the main platform entry only if it has content
      if (mainPlatformPage) {
        platformOrGuideList.push({
          key: platformEntry.key,
          pathname: mainPlatformPage.pathname,
          title: platformEntry.title ?? platformEntry.key ?? '',
          url: platformEntry.url ?? '',
          icon: platformEntry.icon ?? platformEntry.key,
        });
      }

      // Add guide entries as nested items (only if main platform exists)
      // or as top-level items (if only guides have content)
      for (const guide of filteredGuides) {
        platformOrGuideList.push({
          key: `${platformEntry.key}.${guide.name}`,
          pathname: guide.pathname,
          title: guide.title ?? guide.name ?? '',
          url: guide.url ?? '', // Always use the guide-specific URL
          icon: `${platformEntry.key}-${guide.name}`,
          shouldBeNested: !!mainPlatformNode, // Only nest if parent exists
          parentPlatform: platformEntry.key,
        });
      }
    }
  }

  // make the Sidebar aware of the current path
  setServerContext({rootNode, path: ['platform-redirect']});

  // Only redirect to doctree-resolved URLs. Never redirect based on `next` alone
  if (platformOrGuideList.length === 0) {
    return (
      <DocPage frontMatter={{title: defaultTitle, description: ''}}>
        <Alert level="warning">
          We couldn't find documentation for this path on any platform.{' '}
          <SmartLink to="/">Go to the docs home</SmartLink>.
        </Alert>
      </DocPage>
    );
  }

  const requestedPlatform = Array.isArray(platform) ? platform[0] : platform;
  if (requestedPlatform) {
    const requestedKey = requestedPlatform.toLowerCase();
    const fallbackKey = landingPageFallbackGuide(rootNode, requestedKey);
    const validPlatform =
      platformOrGuideList.find(p => p.key === requestedKey) ??
      platformOrGuideList.find(p => p.key === fallbackKey);
    if (validPlatform) {
      return redirect(
        platformUrlFor(validPlatform.url, {
          ...sanitized,
          pathname: validPlatform.pathname,
        })
      );
    }
  }

  const frontMatter = {
    title,
    description,
  };

  return (
    <DocPage frontMatter={frontMatter}>
      <Alert>{platformInfo}</Alert>
      {isTracingAutomatedInstrumentation && (
        <Alert level="warning">
          This page lists only platforms with automated tracing instrumentation. Some
          platforms may be omitted due to technical limitations.
        </Alert>
      )}

      <ul>
        {platformOrGuideList.map(p => (
          <li key={p.key} style={{marginLeft: p.shouldBeNested ? '20px' : '0'}}>
            <SmartLink to={platformUrlFor(p.url, {...sanitized, pathname: p.pathname})}>
              <PlatformIcon
                size={16}
                platform={p.icon}
                style={{marginRight: '0.5rem'}}
                format="sm"
              />
              <h4 style={{display: 'inline-block'}}>{p.title}</h4>
            </SmartLink>
          </li>
        ))}
      </ul>
    </DocPage>
  );
}
