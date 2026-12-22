import {DocNode, nodeForPath} from 'sentry-docs/docTree';

import {CloseSidebarOnNavigation, ScrollActiveLink} from '../focus-active-link';
import {DynamicNav, toTree} from './dynamicNav';
import {SidebarLink, SidebarSeparator} from './sidebarLink';
import styles from './style.module.scss';
import {NavNode} from './types';
import {docNodeToNavNode, getNavNodes} from './utils';

const activeLinkSelector = `.${styles.sidebar} .toc-item .active`;

const devDocsMenuItems: {root: string; title: string}[] = [
  {root: 'getting-started', title: 'Getting Started'},
  {root: 'engineering-practices', title: 'Engineering Practices'},
  {root: 'application-architecture', title: 'Application Architecture'},
  {root: 'development-infrastructure', title: 'Development Infrastructure'},
  {root: 'backend', title: 'Backend'},
  {root: 'frontend', title: 'Frontend'},
  {root: 'services', title: 'Services'},
  {root: 'integrations', title: 'Integrations'},
  {root: 'ingestion', title: 'Ingestion'},
  {root: 'sdk', title: 'SDKs'},
  {root: 'sdk-setup-wizards', title: 'SDK Setup Wizards'},
  {root: 'self-hosted', title: 'Self-Hosted Sentry'},
];

export function DevelopDocsSidebar({
  rootNode,
  sidebarToggleId,
}: {
  path: string;
  rootNode: DocNode;
  sidebarToggleId: string;
}) {
  const getNavTree = (root: string) => {
    const apiNodes: NavNode[] = getNavNodes(
      [nodeForPath(rootNode, root)!],
      docNodeToNavNode
    );
    return toTree(apiNodes);
  };
  return (
    <aside className={`${styles.sidebar} p-3`} data-layout-anchor="left">
      <input type="checkbox" id={sidebarToggleId} className="hidden" />
      <CloseSidebarOnNavigation sidebarToggleId={sidebarToggleId} />
      <style>{':root { --sidebar-width: 300px; }'}</style>
      <div className="flex flex-col items-stretch h-full min-h-0">
        <div className={styles.toc}>
          <ScrollActiveLink activeLinkSelector={activeLinkSelector} />
          <ul data-sidebar-tree>
            {devDocsMenuItems.map(({root, title}) => (
              <DynamicNav
                key={root}
                root={root}
                title={title}
                tree={getNavTree(root)}
                collapsible
              />
            ))}
          </ul>
          <SidebarSeparator />
          <ul data-sidebar-tree>
            <li className="toc-item">
              <SidebarLink
                href="https://open.sentry.io/code-of-conduct/"
                title="Code of Conduct"
              />
            </li>
            <li className="toc-item">
              <SidebarLink href="https://docs.sentry.io" title="User Documentation" />
            </li>
          </ul>
        </div>
      </div>
    </aside>
  );
}
