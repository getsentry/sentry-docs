import type {ReactNode} from 'react';

const ROW_LABELS = {
  prerequisites: 'Before You Start',
  configure: '1. Turn It On',
  send: '2. Send Data',
  verify: '3. Verify',
  links: 'Also on This Page',
};

const ROW_CLASS_NAME = 'grid gap-2 px-4 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:px-5';
const CONTENT_CLASS_NAME = 'min-w-0 [&>:first-child]:!mt-0 [&>:last-child]:!mb-0';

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
    <section className="my-6 rounded-lg border border-[var(--gray-6)] bg-[var(--gray-2)]">
      <h2 className="!m-0 border-b border-[var(--gray-6)] px-4 py-3 sm:px-5">
        {feature} Quick Start
      </h2>
      <div className="divide-y divide-[var(--gray-6)]">
        <QuickStartCardRow label="TL;DR">
          <p>
            {summary} <strong>Done when:</strong> {doneWhen}
          </p>
        </QuickStartCardRow>
        {children}
      </div>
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
