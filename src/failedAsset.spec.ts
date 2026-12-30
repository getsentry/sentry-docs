// @vitest-environment jsdom
import type {ErrorEvent} from '@sentry/nextjs';
import {describe, expect, it} from 'vitest';

import {addFailedAssetContext} from './failedAsset';

function linkErrorEvent(href: string, rel = 'stylesheet') {
  const link = document.createElement('link');
  link.rel = rel;
  link.href = href;
  const domEvent = new Event('error');
  Object.defineProperty(domEvent, 'target', {value: link});
  return domEvent;
}

describe('addFailedAssetContext', () => {
  it('records the URL of a link that failed to load', () => {
    const href = 'https://develop.sentry.dev/_next/static/css/abc123.css';
    const event = addFailedAssetContext(
      {type: undefined, tags: {existing: 'kept'}},
      {originalException: linkErrorEvent(href)}
    );

    expect(event.tags).toEqual({
      existing: 'kept',
      'failed_asset.rel': 'stylesheet',
      'failed_asset.host': 'develop.sentry.dev',
    });
    expect(event.contexts?.failed_asset).toEqual({href, rel: 'stylesheet'});
  });

  it('leaves other errors unchanged', () => {
    const original: ErrorEvent = {type: undefined, tags: {existing: 'kept'}};
    const event = addFailedAssetContext(
      {...original},
      {originalException: new Error('boom')}
    );

    expect(event).toEqual(original);
  });
});
