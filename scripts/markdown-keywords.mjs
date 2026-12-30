const CURRENT_URL_TOKEN = '___CURRENT_URL___';
const CLOUDFLARE_SDK_PACKAGE_TOKEN = '___CLOUDFLARE_SDK_PACKAGE___';

// The guides for `@sentry/nextjs`, which has its own Cloudflare entry.
const NEXTJS_SDK_GUIDE_REGEX =
  /^platforms\/javascript\/guides\/(nextjs|vinext)(\/|\.md$)/;

export function replaceCurrentUrlTokens(markdown, currentUrl) {
  if (!currentUrl) {
    return markdown;
  }

  const url = new URL(currentUrl);
  return markdown.replaceAll(CURRENT_URL_TOKEN, `${url.origin}${url.pathname}`);
}

/**
 * Replaces `___CLOUDFLARE_SDK_PACKAGE___` with the import for the guide of `relativePath`, for
 * example `platforms/javascript/guides/vinext/logs.md`. Keep this in sync with
 * `replaceCloudflareSdkPackage` in src/components/codeKeywords/codeKeywords.tsx.
 */
export function replaceCloudflareSdkPackage(markdown, relativePath) {
  return markdown.replaceAll(
    CLOUDFLARE_SDK_PACKAGE_TOKEN,
    NEXTJS_SDK_GUIDE_REGEX.test(relativePath)
      ? '@sentry/nextjs/cloudflare'
      : '@sentry/cloudflare'
  );
}
