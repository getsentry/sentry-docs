'use client';

import styled from '@emotion/styled';
import {
  Children,
  ReactElement,
  ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

import {CodeBlockProps} from './codeBlock';
import {CodeContext} from './codeContext';
import {KEYWORDS_REGEX, ORG_AUTH_TOKEN_REGEX} from './codeKeywords';
import {updateElementsVisibilityForOptions} from './onboarding';
import {SignInNote} from './signInNote';

// human readable versions of names
const HUMAN_LANGUAGE_NAMES = {
  coffee: 'CoffeeScript',
  cpp: 'C++',
  csharp: 'C#',
  es6: 'JavaScript (ES6)',
  fsharp: 'F#',
  html: 'HTML',
  javascript: 'JavaScript',
  json: 'JSON',
  jsx: 'JSX',
  tsx: 'TSX',
  php: 'PHP',
  powershell: 'PowerShell',
  typescript: 'TypeScript',
  yaml: 'YAML',
  yml: 'YAML',
};

// Keywords that do not depend on the project of a signed-in user.
const NON_PROJECT_KEYWORDS = [
  'CLOUDFLARE_SDK_PACKAGE',
  'PRODUCT_OPTION_START',
  'PRODUCT_OPTION_END',
];

interface CodeTabProps {
  children: React.ReactElement<CodeBlockProps> | React.ReactElement<CodeBlockProps>[];
}

export const showSigninNote = (children: ReactNode) => {
  return Children.toArray(children).some(node => {
    if (typeof node === 'string') {
      // reset regex lastIndex before testing to avoid stale state from previous matches
      KEYWORDS_REGEX.lastIndex = 0;
      ORG_AUTH_TOKEN_REGEX.lastIndex = 0;

      const hasProjectKeyword = [...node.matchAll(KEYWORDS_REGEX)].some(
        match => !NON_PROJECT_KEYWORDS.includes(match[2])
      );

      return hasProjectKeyword || ORG_AUTH_TOKEN_REGEX.test(node);
    }
    return showSigninNote((node as ReactElement).props.children);
  });
};

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  value != null && typeof (value as PromiseLike<unknown>).then === 'function';

// Resolve React lazy elements from RSC serialization (Next.js 15.5+).
// Client component children serialized through RSC boundaries arrive as
// lazy elements with _init/_payload instead of the usual type/props shape.
/** @internal Only exported for testing. */
export function resolveElement(child: any): ReactElement<CodeBlockProps> | null {
  if (child == null || typeof child !== 'object') {
    return null;
  }
  if (child.props) {
    return child;
  }
  if (child._init && child._payload) {
    try {
      return resolveElement(child._init(child._payload));
    } catch (error) {
      // A lazy element that has not loaded yet throws a thenable to suspend
      // rendering. Rethrow it so React renders again once it has loaded,
      // instead of dropping the tab.
      if (isThenable(error)) {
        throw error;
      }
      return null;
    }
  }
  return null;
}

export function CodeTabs({children}: CodeTabProps) {
  const codeBlocks = (Array.isArray(children) ? [...children] : [children])
    .map(resolveElement)
    .filter((child): child is ReactElement<CodeBlockProps> => child !== null);

  // The title is what we use for sorting and also for remembering the
  // selection. If there is no title fall back to the title cased language name
  // (or override from `LANGUAGES`).
  const possibleChoices = codeBlocks.map<string>(({props: {title, language}}) => {
    if (title) {
      return title;
    }
    if (!language) {
      return 'Text';
    }
    if (language in HUMAN_LANGUAGE_NAMES) {
      return HUMAN_LANGUAGE_NAMES[language];
    }

    return language[0].toUpperCase() + language.substring(1);
  });
  const groupId = 'Tabgroup:' + possibleChoices.slice().sort().join('|');

  const codeContext = useContext(CodeContext);
  const [selectedTabIndex, setSelectedTabIndex] = useState<number>(0);
  const [lastScrollOffset, setLastScrollOffset] = useState<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // When the selection switches we scroll so that the box that was toggled
  // stays scrolled like it was before. This is because boxes above the changed
  // box might also toggle and change height.
  useEffect(() => {
    if (containerRef.current === null) {
      return;
    }

    if (lastScrollOffset !== null) {
      const diff = containerRef.current.getBoundingClientRect().y - lastScrollOffset;
      window.scroll(window.scrollX, window.scrollY + diff);
      setLastScrollOffset(null);
    }
  }, [lastScrollOffset]);

  // Update local tab state whenever global context changes
  useEffect(() => {
    const newSelection = possibleChoices.findIndex(
      choice => codeContext?.storedCodeSelection[groupId] === choice
    );
    if (newSelection !== -1) {
      setSelectedTabIndex(newSelection);
    }
  }, [codeContext?.storedCodeSelection, groupId, possibleChoices]);

  // react to possible changes in options when switching tabs
  useEffect(() => {
    updateElementsVisibilityForOptions(codeContext?.onboardingOptions || [], false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedTabIndex]);

  const buttons = possibleChoices.map((choice, idx) => (
    <TabButton
      key={idx}
      type="button"
      data-active={choice === possibleChoices[selectedTabIndex]}
      aria-pressed={choice === possibleChoices[selectedTabIndex]}
      onClick={() => {
        if (containerRef.current) {
          // see useEffect above.
          setLastScrollOffset(containerRef.current.getBoundingClientRect().y);
        }
        codeContext?.updateCodeSelection({groupId, selection: choice});
      }}
    >
      {choice}
    </TabButton>
  ));

  return (
    <Container ref={containerRef}>
      {showSigninNote(codeBlocks[selectedTabIndex]) && <SignInNote />}
      <TabBar>{buttons}</TabBar>
      <CodeBlockWrapper data-sentry-mask>{codeBlocks[selectedTabIndex]}</CodeBlockWrapper>
    </Container>
  );
}

const Container = styled('div')`
  position: relative;
  overflow-y: visible; /* Allow copy button to be visible */

  pre {
    padding: 10px 12px;
    border-radius: 0 0 6px 6px;
    border: 1px solid var(--accent-11);
    border-top: none;
    margin-bottom: 1.5rem;
  }

  @media (max-width: 768px) {
    width: 100%;
    max-width: 100%;
    overflow-x: hidden;
  }
`;

const CodeBlockWrapper = styled('div')`
  position: relative;

  @media (max-width: 768px) {
    width: 100%;
    max-width: 100%;
    overflow-x: hidden;
  }
`;

const TabBar = styled('div')`
  background: var(--code-background);
  border: 1px solid var(--accent-11);
  border-bottom: 1px solid #40364a;
  height: 36px;
  display: flex;
  align-items: center;
  padding: 0 0.5rem;
  border-radius: 6px 6px 0 0;
  width: 100%;
  box-sizing: border-box;
  overflow: hidden; /* Prevent any scrollbars */
  flex-wrap: nowrap; /* Prevent tabs from wrapping */
`;

const TabButton = styled('button')`
  color: #9481a4;
  padding: 7px 6px 4px;
  display: inline-block;
  cursor: pointer;
  border: none;
  font-size: 0.75rem;
  background: none;
  outline: none;
  border-bottom: 3px solid transparent;
  white-space: nowrap;
  flex-shrink: 0;

  &:focus,
  &[data-active='true'] {
    color: #fff;
    border-bottom-color: #6c5fc7;
  }
`;
