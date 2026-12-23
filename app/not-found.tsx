'use client';

import {Button} from '@radix-ui/themes';
import {usePathname} from 'next/navigation';
import {useEffect, useState} from 'react';
import {DevelopDocsHeader} from 'sentry-docs/components/developDocsHeader';
import {Header} from 'sentry-docs/components/header';
import {Search} from 'sentry-docs/components/search';
import {isDeveloperDocs} from 'sentry-docs/docsSite.mjs';
import {DocMetrics} from 'sentry-docs/metrics';

export default function NotFound() {
  const pathname = usePathname() || '';
  const [brokenUrl, setBrokenUrl] = useState('');

  useEffect(() => {
    // Construct URL synchronously from window.location
    const fullUrl = `${window.location.host}${pathname}`;
    setBrokenUrl(fullUrl);

    // Track 404 metric
    const path = pathname.split('/').filter(Boolean);
    let refererType: 'internal' | 'external' | 'direct' = 'direct';

    if (document.referrer) {
      try {
        const referrerUrl = new URL(document.referrer);
        const currentUrl = new URL(window.location.href);
        // Compare origins for exact match
        refererType = referrerUrl.origin === currentUrl.origin ? 'internal' : 'external';
      } catch {
        // Invalid referrer URL
        refererType = 'external';
      }
    }

    DocMetrics.pageNotFound(path, refererType);
  }, [pathname]);

  const reportUrl = `https://github.com/getsentry/sentry-docs/issues/new?template=issue-platform-404.yml&title=🔗 404 Error&url=${brokenUrl}`;
  return (
    <div className="tw-app">
      {isDeveloperDocs ? (
        <DevelopDocsHeader pathname="/" searchPlatforms={[]} />
      ) : (
        <Header pathname="/" searchPlatforms={[]} noSearch />
      )}
      <main id="main" className="px-8 pt-28">
        <h1 className="font-medium text-3xl mb-4">Page Not Found</h1>
        <p className="text-lg">We couldn't find the page you were looking for :(</p>

        <div className="max-w-md pt-8">
          <p className="pb-4">Let's give it another shot:</p>
          <Search
            autoFocus
            landmarkLabel="Missing page"
            path={pathname}
            searchPlatforms={[]}
            showChatBot={false}
            useStoredSearchPlatforms={false}
          />
        </div>
        <div className="pt-8 flex gap-4">
          <Button variant="solid" size="3" asChild>
            <a href={reportUrl} target="_blank" rel="noreferrer">
              Report 404 on GitHub
            </a>
          </Button>
          <Button variant="soft" size="3" asChild>
            <a
              href="https://docsbot.ai/chat/skFEy0qDC01GrRrZ7Crs/EPqsd8nu2XmKzWnd45tL"
              target="_blank"
              rel="noreferrer"
            >
              Ask a Bot
            </a>
          </Button>
        </div>
      </main>
    </div>
  );
}
