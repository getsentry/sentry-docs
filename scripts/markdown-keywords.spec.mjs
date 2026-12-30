import {describe, expect, it} from 'vitest';

import {replaceCloudflareSdkPackage} from './markdown-keywords.mjs';

describe('replaceCloudflareSdkPackage', () => {
  const markdown = 'from "___CLOUDFLARE_SDK_PACKAGE___"';

  it.each([
    'platforms/javascript/guides/vinext.md',
    'platforms/javascript/guides/vinext/logs.md',
    'platforms/javascript/guides/nextjs/manual-setup/cloudflare.md',
  ])('uses the Cloudflare entry of the Next.js SDK in %s', relativePath => {
    expect(replaceCloudflareSdkPackage(markdown, relativePath)).toBe(
      'from "@sentry/nextjs/cloudflare"'
    );
  });

  it.each([
    'platforms/javascript/guides/cloudflare/logs.md',
    'platforms/javascript/guides/nuxt/manual-setup/cloudflare.md',
  ])('uses @sentry/cloudflare in %s', relativePath => {
    expect(replaceCloudflareSdkPackage(markdown, relativePath)).toBe(
      'from "@sentry/cloudflare"'
    );
  });
});
