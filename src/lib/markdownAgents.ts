import {type Agent, DEFAULT_AGENTS} from '@sentry/agent-markdown';

/**
 * Agents docs adds to the shared @sentry/agent-markdown list, which every
 * Sentry site uses. Picked by hand from the ai-robots-txt list (see
 * src/data/ai-robots-txt.json and scripts/sync-ai-agents.mjs), which lists bots
 * site owners may want to block, not clients that want Markdown, so a new
 * upstream name only gets Markdown once someone adds it here.
 *
 * Tokens match case-insensitively anywhere in the user agent. If an app's
 * built-in browser sends a token added here, add that app to `inAppBrowsers`
 * in middleware.ts. Names that belong on every Sentry site should go to the
 * shared package instead.
 */
const DOCS_AGENTS: readonly Agent[] = [
  // Assistants that fetch a page in response to a user's prompt
  {token: 'ExaUser', provider: 'Exa', kind: 'user-fetcher'},
  {token: 'GoogleAgent-URLContext', provider: 'Google', kind: 'user-fetcher'},
  {token: 'kagi-fetcher', provider: 'Kagi', kind: 'user-fetcher'},
  {token: 'Kimi-User', provider: 'Moonshot AI', kind: 'user-fetcher'},
  {token: 'Liner-User', provider: 'Liner', kind: 'user-fetcher'},
  {token: 'NotebookLM', provider: 'Google', kind: 'user-fetcher'},
  {token: 'PhindBot', provider: 'Phind', kind: 'user-fetcher'},
  {token: 'Shap-User', provider: 'Parallel Web Systems', kind: 'user-fetcher'},
  {token: 'TongyiBot', provider: 'Alibaba', kind: 'user-fetcher'},
  {token: 'YiyanBot', provider: 'Baidu', kind: 'user-fetcher'},
  // Coding agents. The Cursor desktop app's browser is a default in-app browser.
  {token: 'Codex', provider: 'OpenAI', kind: 'user-fetcher'},
  {token: 'Copilot', provider: 'GitHub', kind: 'user-fetcher'},
  {token: 'Cursor', provider: 'Anysphere', kind: 'user-fetcher'},
  {token: 'Devin', provider: 'Cognition', kind: 'user-fetcher'},
  {token: 'Google-Gemini-CLI', provider: 'Google', kind: 'user-fetcher'},
  {token: 'opencode', provider: 'OpenCode', kind: 'user-fetcher'},
  {token: 'qodercli', provider: 'Qoder', kind: 'user-fetcher'},
  // AI crawlers
  {token: 'cohere-training-data-crawler', provider: 'Cohere', kind: 'training-crawler'},
];

/**
 * The agents docs serves Markdown to: the shared list first, so its entries win
 * when a user agent holds two tokens, then docs' additions.
 */
export const MARKDOWN_AGENTS: readonly Agent[] = [...DEFAULT_AGENTS, ...DOCS_AGENTS];
