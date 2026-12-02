type Props = {
  /** ISO date of the page's last content change. */
  date: string;
  title: string;
  description?: string;
};

/**
 * Shows when the page last changed, and gives search engines the same date as
 * schema.org `dateModified`. Google asks for the visible date and the
 * structured date to match.
 */
export function LastUpdated({date, title, description}: Props) {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline: title,
    description: description || undefined,
    dateModified: date,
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
      <script
        type="application/ld+json"
        // Escape `<` so page text can't close the script tag.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, '\\u003c'),
        }}
      />
    </p>
  );
}
