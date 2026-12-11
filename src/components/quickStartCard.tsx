import type {ReactNode} from 'react';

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
    <section className="my-5 overflow-hidden rounded-xl border border-[var(--gray-6)] bg-[var(--gray-2)] text-sm shadow-sm">
      <header className="border-b border-[var(--gray-6)] border-l-4 border-l-[var(--accent-purple)] bg-[var(--gray-3)] px-4 py-3">
        <h2 className="!m-0 !text-lg">{feature} Quick Start</h2>
        <p className="!mb-0 !mt-1">
          {summary} <strong>Done when:</strong> {doneWhen}
        </p>
      </header>
      <div className="divide-y divide-[var(--gray-6)]">{children}</div>
    </section>
  );
}

export function QuickStartRow({
  name,
  children,
}: {
  name: keyof typeof ROW_LABELS;
  children: ReactNode;
}) {
  return <QuickStartCardRow label={ROW_LABELS[name]}>{children}</QuickStartCardRow>;
}

function QuickStartCardRow({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className={ROW_CLASS_NAME}>
      <p className="!m-0">
        <strong>{label}</strong>
      </p>
      <div className={CONTENT_CLASS_NAME}>{children}</div>
    </div>
  );
}
