import {JsonLd, SENTRY_ORGANIZATION} from './jsonLd';

type Props = {
  /** ISO date of the page's last content change. */
  date: string;
  title: string;
  /** Canonical URL of the page. */
  url: string;
  description?: string;
};

/**
 * Shows when the page last changed, and gives search engines the same date as
 * schema.org `dateModified`. Google asks for the visible date and the
 * structured date to match.
 */
export function LastUpdated({date, title, url, description}: Props) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: title,
    description: description || undefined,
    dateModified: date,
    url,
    publisher: SENTRY_ORGANIZATION,
  };
  // Formatted in UTC so the visible date matches `dateModified` wherever the page renders.
  const formattedDate = new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  });

  return (
    <p className="mt-0 text-sm text-[var(--gray-11)]">
      Last updated: <time dateTime={date}>{formattedDate}</time>
      <JsonLd data={structuredData} />
    </p>
  );
}
