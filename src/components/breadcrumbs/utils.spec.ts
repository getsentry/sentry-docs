import {describe, expect, it} from 'vitest';

import {breadcrumbListSchema} from './utils';

describe('breadcrumbListSchema', () => {
  it('lists the visible breadcrumbs in order with canonical URLs', () => {
    const schema = breadcrumbListSchema(
      [
        {title: 'Home', to: '/'},
        {title: 'Python', to: '/platforms/python/'},
        {title: 'Migration', to: '/platforms/python/migration/1.x-to-2.x/'},
      ],
      'https://docs.sentry.io'
    );

    expect(schema).toEqual({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {'@type': 'ListItem', position: 1, name: 'Home', item: 'https://docs.sentry.io/'},
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Python',
          item: 'https://docs.sentry.io/platforms/python/',
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: 'Migration',
          item: 'https://docs.sentry.io/platforms/python/migration/1.x-to-2.x',
        },
      ],
    });
  });
});
