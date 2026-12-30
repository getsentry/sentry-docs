'use client';

import Link from 'next/link';
import {Fragment, useCallback, useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {Clipboard} from 'react-feather';
import {usePlausibleEvent} from 'sentry-docs/hooks/usePlausibleEvent';
import ChatGPT from 'sentry-docs/icons/chatgpt';
import Chevron from 'sentry-docs/icons/Chevron';
import Claude from 'sentry-docs/icons/claude';
import Cursor from 'sentry-docs/icons/cursor';
import ExternalLink from 'sentry-docs/icons/external-link';
import Markdown from 'sentry-docs/icons/Markdown';
import {DocMetrics} from 'sentry-docs/metrics';

interface CopyMarkdownButtonProps {
  pathname: string;
}

export function CopyMarkdownButton({pathname}: CopyMarkdownButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [prefetchedContent, setPrefetchedContent] = useState<string | null>(null);
  const buttonRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const {emit} = usePlausibleEvent();

  const fetchMarkdownContent = useCallback(async (): Promise<string> => {
    // PSA: It's expected that this doesn't work on local development since we need
    // the generated markdown files, which only are generated in the deploy pipeline.
    const response = await fetch(`${window.location.origin}/${pathname}.md`);
    if (!response.ok) {
      throw new Error(`Failed to fetch markdown content: ${response.status}`);
    }
    return await response.text();
  }, [pathname]);

  const copyMarkdownToClipboard = async () => {
    setIsLoading(true);
    setCopied(false);
    setError(false);
    setIsOpen(false);

    emit('Copy Page', {props: {page: pathname, source: 'copy_button'}});

    try {
      let content: string;
      if (prefetchedContent) {
        content = prefetchedContent;
      } else {
        content = await fetchMarkdownContent();
      }

      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      // Track successful copy
      DocMetrics.copyPage(pathname, true);
    } catch {
      setError(true);
      setTimeout(() => setError(false), 3000);

      // Track failed copy
      DocMetrics.copyPage(pathname, false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleViewMarkdownClick = () => {
    emit('View Markdown', {props: {page: pathname, source: 'view_link'}});
    DocMetrics.copyPageDropdown(pathname, 'view_markdown');
    setIsOpen(false);
  };

  const handleOpenChatGPTClick = () => {
    emit('Open in ChatGPT', {props: {page: pathname, source: 'chatgpt_link'}});
    DocMetrics.copyPageDropdown(pathname, 'open_chatgpt');
    setIsOpen(false);
  };

  const handleOpenClaudeClick = () => {
    emit('Open in Claude', {props: {page: pathname, source: 'claude_link'}});
    DocMetrics.copyPageDropdown(pathname, 'open_claude');
    setIsOpen(false);
  };

  const handleOpenCursorClick = () => {
    emit('Open in Cursor', {props: {page: pathname, source: 'cursor_link'}});
    DocMetrics.copyPageDropdown(pathname, 'open_cursor');
    setIsOpen(false);
  };

  const handleDropdownToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      emit('Copy Page Dropdown', {props: {page: pathname, action: 'open'}});
      DocMetrics.copyPageDropdown(pathname, 'open');
    }
  };

  useEffect(() => {
    setIsMounted(true);

    const handleClickOutside = (event: MouseEvent) => {
      if (
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  // Pre-fetch markdown content to avoid losing user gesture context. On iOS we can't async
  // fetch on tap because the user gesture is lost by the time we try to update the clipboard.
  useEffect(() => {
    if (!prefetchedContent) {
      const prefetchContent = async () => {
        try {
          const content = await fetchMarkdownContent();
          setPrefetchedContent(content);
        } catch {
          // Silently fail - we'll fall back to regular fetch on click
        }
      };
      prefetchContent();
    }
  }, [pathname, prefetchedContent, fetchMarkdownContent]);

  const getDropdownPosition = () => {
    if (!buttonRef.current) return {top: 0, left: 0};
    const rect = buttonRef.current.getBoundingClientRect();
    return {
      top: rect.bottom + 8,
      left: rect.right - 320,
    };
  };

  const buttonClass =
    'inline-flex items-center text-nowrap h-full text-gray-700 dark:text-[var(--foreground)] bg-transparent border-none cursor-pointer transition-colors duration-150 hover:bg-gray-50 dark:hover:bg-[var(--gray-a4)] active:bg-gray-100 dark:active:bg-[var(--gray-5)] focus:bg-gray-50 dark:focus:bg-[var(--gray-a4)] outline-none';
  const dropdownItemClass =
    'flex items-center gap-3 w-full p-2 px-3 text-left bg-transparent rounded-md transition-colors hover:bg-gray-100 dark:hover:bg-[var(--gray-a4)] font-sans text-gray-900 dark:text-[var(--foreground)]';
  const iconContainerClass =
    'flex items-center justify-center w-7 h-7 bg-gray-100 dark:bg-[var(--gray-a4)] rounded shrink-0';

  return (
    <Fragment>
      <div className="relative inline-block" ref={buttonRef}>
        <div className="inline-flex items-center h-9 border border-gray-200 dark:border-[var(--gray-6)] rounded-full overflow-hidden bg-white dark:bg-[var(--gray-2)]">
          <button
            onClick={copyMarkdownToClipboard}
            className={`${buttonClass} gap-2 px-3.5 text-sm font-medium disabled:opacity-50`}
            style={{borderRadius: '9999px 0 0 9999px'}}
            disabled={isLoading}
          >
            <Clipboard size={16} aria-hidden="true" />
            <span>{error ? 'Failed to copy' : copied ? 'Copied!' : 'Copy page'}</span>
          </button>

          <div className="w-px h-full bg-gray-200 dark:bg-[var(--gray-6)]" />

          <button
            onClick={handleDropdownToggle}
            className={`${buttonClass} px-3`}
            style={{borderRadius: '0 9999px 9999px 0'}}
            aria-label="More page actions"
            aria-expanded={isOpen}
          >
            <Chevron
              aria-hidden="true"
              width={16}
              height={16}
              direction="down"
              className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : 'rotate-0'}`}
            />
          </button>
        </div>
      </div>

      {isMounted &&
        isOpen &&
        createPortal(
          <div
            ref={dropdownRef}
            className="fixed w-80 bg-white dark:bg-[var(--gray-2)] rounded-xl shadow-lg overflow-hidden z-[9999] border border-gray-300 dark:border-[var(--gray-6)]"
            style={{...getDropdownPosition()}}
          >
            <div className="p-1">
              <button
                onClick={copyMarkdownToClipboard}
                className={`${dropdownItemClass} border-none cursor-pointer disabled:opacity-50`}
                disabled={isLoading}
              >
                <div className={iconContainerClass}>
                  <Clipboard size={14} />
                </div>
                <div className="flex-1">
                  <div className={`font-medium text-sm leading-5`}>
                    {error ? 'Failed to copy' : 'Copy page'}
                  </div>
                  <div className="text-xs leading-4 text-gray-500 dark:text-[var(--foreground-secondary)]">
                    {error
                      ? 'Network error - please try again'
                      : 'Copy page as Markdown for LLMs'}
                  </div>
                </div>
              </button>

              <Link
                href={`/${pathname}.md`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${dropdownItemClass} no-underline`}
                onClick={handleViewMarkdownClick}
              >
                <div className={iconContainerClass}>
                  <Markdown width={14} height={14} />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm leading-5 text-gray-900 dark:text-[var(--foreground)]">
                    View as Markdown
                  </div>
                  <div className="text-xs leading-4 text-gray-500 dark:text-[var(--foreground-secondary)]">
                    View this page as plain text
                  </div>
                </div>
              </Link>

              <a
                href={`https://chatgpt.com/?hint=search&q=${encodeURIComponent('Read from ' + window.location.href + ' so I can ask questions about its contents')}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${dropdownItemClass} no-underline`}
                onClick={handleOpenChatGPTClick}
              >
                <div className={iconContainerClass}>
                  <ChatGPT width={14} height={14} />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm leading-5 text-gray-900 dark:text-[var(--foreground)]">
                    Open in ChatGPT <ExternalLink aria-hidden="true" />
                  </div>
                  <div className="text-xs leading-4 text-gray-500 dark:text-[var(--foreground-secondary)]">
                    Ask ChatGPT questions about this page
                  </div>
                </div>
              </a>

              <a
                href={`https://claude.ai/new?q=${encodeURIComponent('Read from ' + window.location.href + ' so I can ask questions about its contents')}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${dropdownItemClass} no-underline`}
                onClick={handleOpenClaudeClick}
              >
                <div className={iconContainerClass}>
                  <Claude width={14} height={14} />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm leading-5 text-gray-900 dark:text-[var(--foreground)]">
                    Open in Claude <ExternalLink aria-hidden="true" />
                  </div>
                  <div className="text-xs leading-4 text-gray-500 dark:text-[var(--foreground-secondary)]">
                    Ask Claude questions about this page
                  </div>
                </div>
              </a>

              <a
                href={`https://cursor.com/link/prompt?text=${encodeURIComponent('Read from ' + window.location.href + ' so I can ask questions about its contents')}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${dropdownItemClass} no-underline`}
                onClick={handleOpenCursorClick}
              >
                <div className={iconContainerClass}>
                  <Cursor width={14} height={14} />
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm leading-5 text-gray-900 dark:text-[var(--foreground)]">
                    Open in Cursor <ExternalLink aria-hidden="true" />
                  </div>
                  <div className="text-xs leading-4 text-gray-500 dark:text-[var(--foreground-secondary)]">
                    Ask Cursor questions about this page
                  </div>
                </div>
              </a>
            </div>
          </div>,
          document.body
        )}
    </Fragment>
  );
}
