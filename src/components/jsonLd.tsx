/**
 * Sentry as a schema.org Organization. It has the same `@id` as the
 * Organization on sentry.io, so search engines treat both as one entity.
 */
export const SENTRY_ORGANIZATION = {
  '@type': 'Organization',
  '@id': 'https://sentry.io/#organization',
  name: 'Sentry',
  url: 'https://sentry.io/',
};

/** Renders schema.org structured data as a JSON-LD script tag. */
export function JsonLd({data}: {data: Record<string, unknown>}) {
  return (
    <script
      type="application/ld+json"
      // Escape `<` so page text can't close the script tag.
      dangerouslySetInnerHTML={{__html: JSON.stringify(data).replace(/</g, '\\u003c')}}
    />
  );
}
