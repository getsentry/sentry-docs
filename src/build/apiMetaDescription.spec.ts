import {describe, expect, test} from 'vitest';

import {apiCategoryMetaDescription, apiMetaDescription} from './apiMetaDescription';

describe('apiMetaDescription', () => {
  test('uses the first paragraph, on one line', () => {
    expect(
      apiMetaDescription(
        'Return details on an issue, including its\nbasic stats.\n\nSecond paragraph.'
      )
    ).toBe('Return details on an issue, including its basic stats.');
  });

  test('adds a missing period', () => {
    expect(apiMetaDescription('Delete a monitor')).toBe('Delete a monitor.');
  });

  test('removes link and emphasis markers', () => {
    expect(
      apiMetaDescription(
        "**Deprecated**: Use the [*Organization* Issues endpoint](/api/events/list-an-organizations-issues/) or `me`'s."
      )
    ).toBe("Deprecated: Use the Organization Issues endpoint or me's.");
  });

  test('keeps angle brackets inside code', () => {
    expect(
      apiMetaDescription('Use the number in the `/seer/investigations/<id>/` URL.')
    ).toBe('Use the number in the /seer/investigations/<id>/ URL.');
  });

  test('keeps only the whole sentences that fit', () => {
    const first = 'Create a new team bound to an organization.';
    const second = 'Requires at least one of the `name` or `slug` body params to be set.';
    const third =
      'This sentence would take the description over the limit for its length.';

    expect(apiMetaDescription(`${first} ${second}\n${third}`)).toBe(
      'Create a new team bound to an organization. Requires at least one of the name or slug body params to be set.'
    );
  });

  test('keeps a first sentence that is over the limit', () => {
    const first = `Return ${'a very long list of things, '.repeat(8)}and nothing else.`;

    expect(apiMetaDescription(`${first} Second sentence.`)).toBe(first);
  });

  test('does not end a sentence at an abbreviation or a dot in a URL', () => {
    const first = `Send requests to a region domain, e.g. US customers use \`us.sentry.io\`, ${'and so on, '.repeat(8)}as needed.`;

    expect(apiMetaDescription(`${first} Second sentence.`)).toBe(
      first.replaceAll('`', '')
    );
  });

  test('ends a list introduction with a period', () => {
    expect(
      apiMetaDescription(
        'Codes depend on the team:\n- **`201`**: Added.\n- **`204`**: No.'
      )
    ).toBe('Codes depend on the team.');
    expect(apiMetaDescription('Retrieve the state of a fix including:\n\n- Status')).toBe(
      'Retrieve the state of a fix.'
    );
  });

  test('returns nothing without text', () => {
    expect(apiMetaDescription(undefined)).toBeUndefined();
    expect(apiMetaDescription('')).toBeUndefined();
  });
});

describe('apiCategoryMetaDescription', () => {
  test('adds context to a stub that the page does not show', () => {
    expect(apiCategoryMetaDescription({tagDescription: 'Endpoints for teams'})).toBe(
      'Sentry API reference. Endpoints for teams.'
    );
  });

  test('uses text that the page shows as it is', () => {
    const description = 'Explore your [events](/product/explore/)';
    expect(apiCategoryMetaDescription({description, tagDescription: description})).toBe(
      'Explore your events.'
    );
  });
});
