import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';

import {replaceCloudflareSdkPackage, replaceCurrentUrlTokens} from './codeKeywords';

describe('replaceCurrentUrlTokens', () => {
  it('replaces the current URL placeholder without query parameters or fragments', () => {
    const result = replaceCurrentUrlTokens(
      'Follow ___CURRENT_URL___ to continue.',
      'https://docs.sentry.io/platforms/javascript/?source=agent#setup'
    );

    expect(result).toBe(
      'Follow https://docs.sentry.io/platforms/javascript/ to continue.'
    );
  });
});

describe('replaceCloudflareSdkPackage', () => {
  const code = (
    <code>
      <span>import * as Sentry from </span>
      <span>&quot;___CLOUDFLARE_SDK_PACKAGE___&quot;</span>
    </code>
  );
  const render = (sdkPackage?: string | null) =>
    renderToStaticMarkup(<pre>{replaceCloudflareSdkPackage(code, sdkPackage)}</pre>);

  it('uses the Cloudflare entry of the Next.js SDK in guides for @sentry/nextjs', () => {
    expect(render('@sentry/nextjs')).toContain('&quot;@sentry/nextjs/cloudflare&quot;');
  });

  it('uses @sentry/cloudflare in all other guides', () => {
    expect(render('@sentry/cloudflare')).toContain('&quot;@sentry/cloudflare&quot;');
    expect(render(null)).toContain('&quot;@sentry/cloudflare&quot;');
  });

  it('returns children without the placeholder unchanged', () => {
    const children = <span>import * as Sentry</span>;
    expect(replaceCloudflareSdkPackage(children, '@sentry/nextjs')).toBe(children);
  });
});
