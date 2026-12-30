import type {ErrorEvent, EventHint} from '@sentry/nextjs';

/**
 * A `<link>` that fails to load (for example a lazily loaded stylesheet) can
 * reject a promise with the raw DOM `error` Event. Sentry then reports
 * "Event `Event` (type=error) captured as promise rejection" without saying
 * which file failed. Record the failed URL so these events can be traced to
 * an asset. Grouping is left alone: chunk URLs change on every deploy.
 */
export function addFailedAssetContext(event: ErrorEvent, hint: EventHint): ErrorEvent {
  const target = (hint.originalException as {target?: unknown} | null)?.target;
  if (!(target instanceof HTMLLinkElement) || !target.href) {
    return event;
  }

  event.tags = {
    ...event.tags,
    'failed_asset.rel': target.rel,
    'failed_asset.host': new URL(target.href).host,
  };
  event.contexts = {
    ...event.contexts,
    failed_asset: {href: target.href, rel: target.rel},
  };
  return event;
}
