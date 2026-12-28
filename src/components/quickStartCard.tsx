import {ChevronDownIcon} from '@radix-ui/react-icons';
import {Fragment, type ReactNode} from 'react';

const ROW_LABELS = {
  prerequisites: 'Prerequisites',
  configure: '1. Configure',
  send: '2. Send data',
  verify: '3. Verify',
  links: 'On this page',
};

const ROW_CLASS_NAME =
  'grid gap-1.5 px-4 py-2.5 sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-3';
const CONTENT_CLASS_NAME =
  'min-w-0 [&>p]:my-2 [&>:first-child]:!mt-0 [&>:last-child]:!mb-0';

export function QuickStartCard({
  feature,
  summary,
  doneWhen,
  children,
}: {
  feature: string;
  summary: string;
  doneWhen: string;
  children: ReactNode;
}) {
  return (
    <SummaryCard
      title={`${feature} Quick Start`}
      summary={
        <Fragment>
          {summary} <strong>Done when:</strong> {doneWhen}
        </Fragment>
      }
    >
      {children}
    </SummaryCard>
  );
}

export function QuickStartRow({
  name,
  children,
}: {
  name: keyof typeof ROW_LABELS;
  children: ReactNode;
}) {
  return <SummaryCardRow label={ROW_LABELS[name]}>{children}</SummaryCardRow>;
}

/**
 * Same card as QuickStartCard, for pages that explain a product area instead
 * of setting one up. Rows take free-form labels.
 */
export function PageSummary({
  title,
  summary,
  children,
}: {
  children: ReactNode;
  summary: string;
  title: string;
}) {
  return (
    <SummaryCard title={title} summary={summary}>
      {children}
    </SummaryCard>
  );
}

export function PageSummaryRow({label, children}: {children: ReactNode; label: string}) {
  return <SummaryCardRow label={label}>{children}</SummaryCardRow>;
}

function SummaryCard({
  title,
  summary,
  children,
}: {
  children: ReactNode;
  summary: ReactNode;
  title: string;
}) {
  return (
    <details
      open
      className="group my-5 overflow-hidden rounded-xl border border-[var(--gray-6)] bg-[var(--gray-2)] text-sm shadow-sm"
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 border-l-4 border-l-[var(--accent-purple)] bg-[var(--gray-3)] px-4 py-3 group-open:pb-0 [&::-webkit-details-marker]:hidden">
        <h2 className="!m-0 min-w-0 flex-1 !text-lg">{title}</h2>
        <ChevronDownIcon
          aria-hidden
          className="h-5 w-5 shrink-0 -rotate-90 transition-transform group-open:rotate-0"
        />
      </summary>
      {/* Outside <summary> so Markdown exports keep the title and summary as separate blocks. */}
      <p className="!m-0 border-b border-l-4 border-[var(--gray-6)] border-l-[var(--accent-purple)] bg-[var(--gray-3)] px-4 pb-3 pt-1">
        {summary}
      </p>
      <div className="divide-y divide-[var(--gray-6)]">{children}</div>
    </details>
  );
}

function SummaryCardRow({label, children}: {children: ReactNode; label: string}) {
  return (
    <div className={ROW_CLASS_NAME}>
      <p className="!m-0">
        <strong>{label}</strong>
      </p>
      <div className={CONTENT_CLASS_NAME}>{children}</div>
    </div>
  );
}
