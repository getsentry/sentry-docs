import {renderToStaticMarkup} from 'react-dom/server';
import {describe, expect, it} from 'vitest';

import {LastUpdated} from './lastUpdated';

describe('LastUpdated', () => {
  it('shows the same date as the structured data', () => {
    const html = renderToStaticMarkup(
      <LastUpdated
        date="2026-11-20T23:30:00.000Z"
        title="Python"
        url="https://docs.sentry.io/platforms/python/"
        description="Set up"
      />
    );

    expect(html).toContain(
      'Last updated: <time dateTime="2026-11-20T23:30:00.000Z">November 20, 2026</time>'
    );
    const json = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)![1];
    expect(JSON.parse(json)).toEqual({
      '@context': 'https://schema.org',
      '@type': 'TechArticle',
      headline: 'Python',
      description: 'Set up',
      dateModified: '2026-11-20T23:30:00.000Z',
      url: 'https://docs.sentry.io/platforms/python/',
      publisher: {
        '@type': 'Organization',
        '@id': 'https://sentry.io/#organization',
        name: 'Sentry',
        url: 'https://sentry.io/',
      },
    });
  });

  it('escapes text that could close the script tag', () => {
    const html = renderToStaticMarkup(
      <LastUpdated
        date="2026-11-20T00:00:00.000Z"
        title="</script><b>x</b>"
        url="https://docs.sentry.io/"
      />
    );

    expect(html).not.toContain('</script><b>');
    expect(html).toContain('\\u003c/script>');
  });
});
