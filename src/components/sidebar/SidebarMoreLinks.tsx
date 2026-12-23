'use client';

import {ChevronDownIcon, ChevronRightIcon} from '@radix-ui/react-icons';
import {Fragment, useState} from 'react';

import {SidebarLink} from './sidebarLink';
import styles from './style.module.scss';

export function SidebarMoreLinks() {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <ul data-sidebar-tree>
      <li className="mb-3" data-sidebar-branch>
        <ul data-sidebar-tree>
          {/* Always visible links */}
          <li className="toc-item">
            <SidebarLink
              href="https://sentry.io/changelog/"
              title="Product Changelog"
              className="font-bold"
            />
          </li>
          <li className="toc-item">
            <SidebarLink
              href="https://sandbox.sentry.io/"
              title="Sandbox"
              className="font-bold"
            />
          </li>

          {/* Collapsible "Manage" section - styled to match SidebarLink */}
          <li className="toc-item">
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className={`${styles['sidebar-link']} font-bold`}
              aria-expanded={isExpanded}
              data-sidebar-link
            >
              <div className={styles['sidebar-link-content']}>
                <span>More</span>
              </div>
              {isExpanded ? (
                <ChevronDownIcon className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronRightIcon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </li>
          {isExpanded && (
            <Fragment>
              <li className="toc-item">
                <SidebarLink href="https://discord.gg/sentry" title="Discord" />
              </li>
              <li className="toc-item">
                <SidebarLink href="https://www.sentry.help/en/" title="Support" />
              </li>
              <li className="toc-item">
                <SidebarLink
                  href="https://develop.sentry.dev/self-hosted/"
                  title="Self-Hosting Sentry"
                />
              </li>
              <li className="toc-item">
                <SidebarLink
                  href="https://develop.sentry.dev"
                  title="Developer Documentation"
                />
              </li>
            </Fragment>
          )}
        </ul>
      </li>
    </ul>
  );
}
