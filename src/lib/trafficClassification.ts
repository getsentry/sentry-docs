/**
 * Shared traffic classification types and patterns.
 * Used by middleware (for classification) and tracesSampler (for metrics).
 */

/**
 * Traffic type classification for metrics and sampling decisions.
 */
export type TrafficType = 'ai_agent' | 'bot' | 'user' | 'unknown';

/**
 * AI agents we want to track for docs/markdown consumption visibility.
 * These fetch markdown content and we need performance data on serving to agentic tools.
 * Also used by middleware to decide whether to serve markdown content.
 */
export const AI_AGENT_PATTERN =
  /claude|anthropic|gptbot|chatgpt|openai|cursor|codex|copilot|perplexity|cohere|gemini/i;

/**
 * AI crawlers and assistants that AI_AGENT_PATTERN doesn't cover, from the list
 * sentry.io and the changelog use. Docs serves them HTML, but middleware still
 * reports their visits to Profound.
 */
export const OTHER_AI_BOT_PATTERN =
  /bytespider|ccbot|applebot-extended|meta-external(?:agent|fetcher)|facebookbot|youbot|diffbot|ai2bot|amazonbot|amzn-user|mistralai-user|deepseek|duckassistbot|google-(?:agent|notebooklm|cloudvertexbot|extended)|openclaw/i;

/**
 * Agents beyond AI_AGENT_PATTERN that get Markdown for page URLs. Opt-in: each
 * name is chosen by hand from the ai-robots-txt list (see
 * src/data/ai-robots-txt.json and scripts/sync-ai-agents.mjs), which lists bots
 * site owners may want to block, not clients that want Markdown.
 *
 * Only add clients that fetch a page to read it for a person: assistants
 * answering a prompt, coding agents, and notebook sources. Leave out search
 * indexers and training crawlers, which should see what browsers see, and
 * agents that drive a browser (Operator, GoogleAgent-Mariner, NovaAct), which
 * need the HTML to navigate.
 */
const MARKDOWN_AGENTS = [
  // Assistants that fetch a page in response to a user's prompt
  'Amzn-User',
  'ExaUser',
  'GoogleAgent-URLContext',
  'kagi-fetcher',
  'Kimi-User',
  'Liner-User',
  'Meta-ExternalFetcher',
  'MistralAI-User',
  'PhindBot',
  'Shap-User',
  'TongyiBot',
  'YiyanBot',
  // Pages a user adds as a notebook source (also matches Google-NotebookLM)
  'NotebookLM',
  // Coding agents
  'Devin',
  'opencode',
  'qodercli',
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * AI_AGENT_PATTERN plus MARKDOWN_AGENTS, matched as whole tokens so `Devin`
 * doesn't match `Devinci`. Kept separate from AI_AGENT_PATTERN, which also
 * drives classification metrics and 100% trace sampling.
 */
export const MARKDOWN_AGENT_PATTERN = new RegExp(
  `${AI_AGENT_PATTERN.source}|(?<![a-z0-9])(?:${MARKDOWN_AGENTS.map(escapeRegExp).join('|')})(?![a-z0-9])`,
  'i'
);

/**
 * Whether a user agent should get Markdown for a page URL, whatever its
 * Accept header says.
 */
export function isMarkdownAgent(userAgentString: string): boolean {
  return MARKDOWN_AGENT_PATTERN.test(userAgentString);
}

/**
 * Bots/crawlers to filter out (SEO crawlers, social media, testing tools, monitors).
 * Used as fallback when Next.js isBot detection isn't available.
 */
export const BOT_PATTERN =
  /googlebot|bingbot|yandexbot|baiduspider|duckduckbot|applebot|ahrefsbot|semrushbot|dotbot|mj12bot|slackbot|twitterbot|linkedinbot|telegrambot|discordbot|facebookexternalhit|whatsapp|crawler|spider|scraper|headless|phantomjs|selenium|puppeteer|playwright|lighthouse|pagespeed|gtmetrix|pingdom|uptimerobot/i;

/**
 * Sample rates by traffic type.
 */
export const SAMPLE_RATES: Record<TrafficType, number> = {
  ai_agent: 1, // 100% - full visibility into agentic docs consumption
  bot: 0, // 0% - filter out noise
  user: 0.3, // 30% - reasonable sample of real users
  unknown: 0.3, // 30% - same as users, but tracked separately
};

/**
 * Middleware root spans can't be classified at sampling time (see
 * src/tracesSampler.ts), so this rate is applied blind to all traffic.
 * ~1% of 2.4M requests/day ≈ 24k spans/day.
 */
export const MIDDLEWARE_SAMPLE_RATE = 0.01;

/**
 * Checks if the input matches the pattern.
 * Returns the matched substring (lowercase), or undefined if no match.
 */
export function matchPattern(input: string, pattern: RegExp): string | undefined {
  const match = input.match(pattern);
  return match ? match[0].toLowerCase() : undefined;
}
