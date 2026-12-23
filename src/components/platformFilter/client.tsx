'use client';
import * as Collapsible from '@radix-ui/react-collapsible';
import {TriangleRightIcon} from '@radix-ui/react-icons';
import classNames from 'classnames';
import {matchSorter, rankings} from 'match-sorter';
import Link from 'next/link';
import {Fragment, useMemo, useState} from 'react';
import {type Platform} from 'sentry-docs/types';
import {splitToChunks, uniqByReference} from 'sentry-docs/utils';

import {PlatformIcon} from '../platformIcon';
import {guideGroupTitle, sortRuntimesFirst} from '../platformSelector/guideGroups';
import styles from './style.module.scss';

export function PlatformFilterClient({platforms}: {platforms: Platform[]}) {
  const platformsAndGuides = platforms
    .map(p => [
      p,
      p.guides.map(g => ({...g, platform: p})),
      p.integrations.map(integ => ({...integ, platform: p})),
    ])
    .flat(2);
  const [filter, setFilter] = useState('');

  const matches = useMemo(() => {
    if (!filter) {
      return platformsAndGuides;
    }
    // any of these fields can be used to match the search value
    const keys = ['title', 'aliases', 'name', 'sdk', 'keywords', 'platformTitle'];
    const matches_ = matchSorter(platformsAndGuides, filter, {
      keys,
      threshold: rankings.CONTAINS,
    });
    return matches_;
  }, [filter, platformsAndGuides]);

  const matchKeys = useMemo(() => {
    return matches.map(x => x.key);
  }, [matches]);

  const platformColumns: Platform[][] = splitToChunks(
    3,
    uniqByReference(matches.map(x => (x.type === 'platform' ? x : x.platform))).map(p => {
      return {
        ...p,
        guides: matches
          .filter(m => m.type === 'guide' && m.platform.key === p.key)
          .map(m => p.guides.find(g => g.key === m.key)!)
          .filter(Boolean),
        integrations: p.integrations.filter(i => matches.some(m => m.key === i.key)),
      };
    })
  );

  return (
    <div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-8 md:items-end">
        <div className="lg:col-span-2 space-y-2">
          <h2 id="platform-specific-docs" className="text-xl font-semibold">
            Platform-specific docs
          </h2>
          <p className="m-0">If you use it, we probably support it.</p>
        </div>
        <div className="w-full flex justify-end" role="search" aria-label="SDKs">
          <input
            placeholder="Search SDKs"
            aria-label="Search SDKs"
            className={`${styles.input}`}
            value={filter}
            onChange={e => setFilter(e.target.value)}
          />
        </div>
      </div>
      {matches.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {platformColumns.map((column, i) => (
            <div key={i} className={`flex flex-col gap-4 ${styles.platform}`}>
              {column.map(platform =>
                platform.guides.length === 0 && platform.integrations.length === 0 ? (
                  <Link
                    href={platform.url}
                    key={platform.key}
                    style={{
                      textDecoration: 'none',
                      color: 'var(--foreground) !important',
                    }}
                  >
                    <div className={styles.StandalonePlatform}>
                      <PlatformIcon
                        size={20}
                        platform={platform.icon ?? platform.key}
                        format="lg"
                        className={`${styles.PlatformIcon} !border-none !shadow-none`}
                      />
                      {platform.title}
                    </div>
                  </Link>
                ) : (
                  <PlatformWithGuides
                    key={platform.key}
                    platform={platform}
                    matchKeys={matchKeys}
                    // force expand if the filter is long enough to have few results
                    forceExpand={filter.length >= 2}
                    showGuideGroups={filter === ''}
                  />
                )
              )}
            </div>
          ))}
        </div>
      )}
      {!matches.length && (
        <div className="col-span-3 text-center text-gray-600">No SDKs found</div>
      )}
    </div>
  );
}

function PlatformWithGuides({
  platform,
  forceExpand,
  matchKeys,
  showGuideGroups,
}: {
  forceExpand: boolean;
  matchKeys: string[];
  platform: Platform;
  /** Lists the runtime guides first and shows titles above them and the guides after them. */
  showGuideGroups: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  const guides = useMemo(() => {
    const showPlatformInContent = matchKeys.includes(platform.key);

    // This is the case if `platformTitle` is configured for a platform
    // In this case, we do not need to add the platform to the list of guides
    const hasGuideWithPlatformKey = platform.guides.some(g => g.key === platform.key);

    const platformAndGuides =
      showPlatformInContent && !hasGuideWithPlatformKey
        ? [platform, ...platform.guides]
        : platform.guides;
    return showGuideGroups
      ? sortRuntimesFirst(platform.key, platformAndGuides)
      : platformAndGuides;
  }, [matchKeys, platform, showGuideGroups]);

  return (
    <Collapsible.Root
      className={styles.CollapsibleRoot}
      open={forceExpand || expanded}
      onOpenChange={setExpanded}
    >
      <Collapsible.Trigger asChild className={classNames(styles.CollapsibleTrigger)}>
        <button type="button">
          <span className={styles.PlatformTitle} key={platform.key}>
            <PlatformIcon
              size={20}
              platform={platform.icon ?? platform.key}
              format="lg"
              className={`${styles.PlatformIcon} !border-none !shadow-none`}
            />
            {platform.title}
          </span>
          <span className={styles.ChevronButton}>
            <TriangleRightIcon
              className={styles.CollapsibleChevron}
              aria-hidden
              width="20"
              height="20"
            />
          </span>
        </button>
      </Collapsible.Trigger>
      <Collapsible.Content
        className={classNames(styles.CollapsibleContent)}
        // scrollable if there are more than 8 (arbitrary limit) guides
        data-scrollable={platform.guides.length >= 8 || platform.integrations.length >= 8}
      >
        {guides.map((guide, i) => {
          const groupTitle = showGuideGroups && guideGroupTitle(platform.key, guides, i);
          return (
            <Fragment key={guide.key}>
              {groupTitle && <div className={styles.GuideGroupTitle}>{groupTitle}</div>}
              <Link
                href={guide.url}
                style={{textDecoration: 'none', color: 'var(--foreground) !important'}}
              >
                <div
                  className={styles.Guide}
                  style={{
                    animationDelay: `${i * 5}ms`,
                  }}
                >
                  <PlatformIcon
                    size={20}
                    platform={guide.icon ?? guide.key}
                    format="lg"
                    className={styles.PlatformIcon}
                  />
                  {guide.title}
                </div>
              </Link>
            </Fragment>
          );
        })}
        {platform.guides.length === 0 &&
          platform.integrations.map((integ, i) => {
            return (
              <Link href={integ.url} key={integ.key}>
                <div
                  className={styles.Guide}
                  style={{
                    animationDelay: `${i * 5}ms`,
                  }}
                >
                  <PlatformIcon
                    size={20}
                    format="lg"
                    platform={integ.icon}
                    className={styles.Platform}
                  />
                  {integ.name}
                </div>
              </Link>
            );
          })}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
