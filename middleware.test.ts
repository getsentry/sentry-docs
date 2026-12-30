import {unstable_doesMiddlewareMatch} from 'next/experimental/testing/server';
import {type NextFetchEvent, NextRequest} from 'next/server';
import {afterEach, describe, expect, it, vi} from 'vitest';

// Helper to import the middleware module fresh with given env vars.
// isDeveloperDocs and redirectMap are evaluated at module load time,
// so we need a fresh import per env var scenario.
const ENV_KEYS = ['NEXT_PUBLIC_DEVELOPER_DOCS'] as const;

async function importMiddleware(env: Record<string, string> = {}) {
  vi.resetModules();
  vi.unstubAllEnvs();

  // Save originals so we can restore after import
  const saved = new Map<string, string>();
  for (const key of ENV_KEYS) {
    if (key in process.env) {
      saved.set(key, process.env[key]!);
    }
    delete process.env[key];
  }

  for (const [key, value] of Object.entries(env)) {
    vi.stubEnv(key, value);
  }

  const mod = await import('./middleware');

  vi.unstubAllEnvs();

  // Restore any originals that were deleted
  for (const [key, value] of saved) {
    process.env[key] = value;
  }

  return mod;
}

function makeRequest(path: string): NextRequest {
  return new NextRequest(new URL(path, 'http://localhost:3000'));
}

function isRedirect(res: Response): boolean {
  return res.status === 301 || res.status === 302;
}

describe('middleware redirect set selection', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // "/" only exists in DEVELOPER_DOCS_REDIRECTS, so it's a good signal
  // for which redirect set is active without hardcoding destinations.

  describe('when NEXT_PUBLIC_DEVELOPER_DOCS is set', () => {
    it('activates developer docs redirect set', async () => {
      const {middleware} = await importMiddleware({NEXT_PUBLIC_DEVELOPER_DOCS: '1'});
      expect(isRedirect(middleware(makeRequest('/')))).toBe(true);
    });

    it('does not use user docs redirects', async () => {
      const {middleware} = await importMiddleware({NEXT_PUBLIC_DEVELOPER_DOCS: '1'});
      // user-docs-only path should not redirect in developer docs mode
      expect(isRedirect(middleware(makeRequest('/platforms/python/http_errors/')))).toBe(
        false
      );
    });
  });

  describe('when NEXT_PUBLIC_DEVELOPER_DOCS is not set (docs.sentry.io)', () => {
    it('activates user docs redirect set', async () => {
      const {middleware} = await importMiddleware({});
      // "/" should NOT redirect in user docs mode
      expect(isRedirect(middleware(makeRequest('/')))).toBe(false);
    });

    it('does not use developer docs redirects', async () => {
      const {middleware} = await importMiddleware({});
      // developer-docs-only path "/docs-components/" should not redirect
      expect(isRedirect(middleware(makeRequest('/docs-components/')))).toBe(false);
    });
  });

  describe('pass-through', () => {
    it('does not redirect unknown paths', async () => {
      const {middleware} = await importMiddleware({});
      expect(isRedirect(middleware(makeRequest('/not/a/real/path/')))).toBe(false);
    });

    it('does not redirect unknown paths in developer docs mode', async () => {
      const {middleware} = await importMiddleware({NEXT_PUBLIC_DEVELOPER_DOCS: '1'});
      expect(isRedirect(middleware(makeRequest('/not/a/real/path/')))).toBe(false);
    });
  });
});

describe('non-production host indexing', () => {
  it('adds a noindex header on localhost', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms/java/'));
    expect(res.headers.get('X-Robots-Tag')).toBe('noindex');
  });
});

describe('production build-url redirect to canonical (Deployment Protection off)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function makeHostRequest(
    url: string,
    method = 'GET',
    headers?: HeadersInit
  ): NextRequest {
    return new NextRequest(new URL(url), {method, headers});
  }

  it('redirects a non-canonical production host to the canonical host', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://sentry-docs-abc123.vercel.app/platforms/javascript/')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe(
      'https://docs.sentry.io/platforms/javascript/'
    );
  });

  it('preserves query strings when redirecting', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://sentry-docs-git-master-getsentry.vercel.app/search/?q=x')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://docs.sentry.io/search/?q=x');
  });

  it('redirects to develop.sentry.dev in developer docs mode', async () => {
    const {middleware} = await importMiddleware({NEXT_PUBLIC_DEVELOPER_DOCS: '1'});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://develop-docs-abc123.vercel.app/getting-started/')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe(
      'https://develop.sentry.dev/getting-started/'
    );
  });

  it('does not redirect requests already on the canonical host', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(makeHostRequest('https://docs.sentry.io/platforms/'));
    expect(res.status).not.toBe(308);
  });

  it('leaves preview deployments accessible (no redirect)', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'preview');
    const res = middleware(
      makeHostRequest('https://sentry-docs-git-my-branch.sentry.dev/getting-started/')
    );
    expect(res.status).not.toBe(308);
  });

  it('does nothing locally (VERCEL_ENV unset)', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', '');
    const res = middleware(makeHostRequest('https://sentry-docs-abc123.vercel.app/foo/'));
    expect(res.status).not.toBe(308);
  });

  it('redirects HEAD requests', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://sentry-docs-abc123.vercel.app/foo/', 'HEAD')
    );
    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('https://docs.sentry.io/foo/');
  });

  it('does not redirect non-page requests', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://sentry-docs-abc123.vercel.app/foo/', 'POST')
    );
    expect(res.status).not.toBe(308);
  });

  it('serves a production build URL to the evals pin header', async () => {
    const {middleware} = await importMiddleware({});
    vi.stubEnv('VERCEL_ENV', 'production');
    const res = middleware(
      makeHostRequest('https://sentry-docs-abc123.vercel.app/llms.txt', 'GET', {
        'x-sentry-evals-pin': '1',
      })
    );
    expect(res.status).not.toBe(308);
  });
});

describe('redirects for .md exports', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['/product/sentry-basics/sampling.md', '/organization/dynamic-sampling.md'],
    [
      '/platforms/javascript/guides/react/sourcemaps/multiple-origins.md',
      '/platforms/javascript/guides/react/sourcemaps.md',
    ],
    [
      '/pricing/quotas/manage-event-stream-guide/adjusting-quotas.md',
      '/pricing/quotas/manage-event-stream-guide.md#adjusting-quotas',
    ],
  ])('redirects %s to %s', async (from, to) => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest(from));
    expect(isRedirect(res)).toBe(true);
    expect(res.headers.get('location')).toBe(`http://localhost:3000${to}`);
  });

  it('redirects to external destinations unchanged', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/product/sentry-mcp.md'));
    expect(isRedirect(res)).toBe(true);
    expect(res.headers.get('location')).toBe('https://mcp.sentry.dev/');
  });

  it('serves .md exports of pages that are not redirected', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms/apple/cocoa.md'));
    expect(isRedirect(res)).toBe(false);
  });
});

describe('canonical Link header on .md responses', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('adds Link rel=canonical pointing to the HTML page for a deep path', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms/apple/cocoa.md'));
    expect(res.headers.get('Link')).toContain(
      '<https://docs.sentry.io/platforms/apple/cocoa/>; rel="canonical"'
    );
  });

  it.each([
    '/platforms/java/migration/7.x-to-8.0',
    '/platforms/python/migration/1.x-to-2.x',
  ])('does not add a trailing slash to a dotted document path: %s', async path => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest(`${path}.md`));
    expect(res.headers.get('Link')).toContain(
      `<https://docs.sentry.io${path}>; rel="canonical"`
    );
  });

  it('maps /index.md to the root canonical URL', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/index.md'));
    expect(res.headers.get('Link')).toContain(
      '<https://docs.sentry.io/>; rel="canonical"'
    );
  });

  it('handles top-level .md paths', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms.md'));
    expect(res.headers.get('Link')).toContain(
      '<https://docs.sentry.io/platforms/>; rel="canonical"'
    );
  });

  it('uses develop.sentry.dev origin in developer docs mode', async () => {
    const {middleware} = await importMiddleware({NEXT_PUBLIC_DEVELOPER_DOCS: '1'});
    const res = middleware(makeRequest('/platforms/apple/cocoa.md'));
    expect(res.headers.get('Link')).toContain(
      '<https://develop.sentry.dev/platforms/apple/cocoa/>; rel="canonical"'
    );
  });

  it('uses the Markdown URL itself as canonical for /sitemap.md', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/sitemap.md'));
    expect(res.headers.get('Link')).toContain(
      '<https://docs.sentry.io/sitemap.md>; rel="canonical"'
    );
  });

  it('adds Vary: Accept to .md responses', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms/apple/cocoa.md'));
    expect(res.headers.get('Vary')).toBe('Accept');
  });
});

describe('HTML pages advertise their Markdown version', () => {
  it('links the Markdown export and llms.txt', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/platforms/apple/cocoa/'));
    expect(res.headers.get('Link')).toBe(
      '<https://docs.sentry.io/platforms/apple/cocoa.md>; rel="alternate"; type="text/markdown", ' +
        '<https://docs.sentry.io/llms.txt>; rel="describedby"'
    );
  });

  it('maps the root page to /index.md', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(makeRequest('/'));
    expect(res.headers.get('Link')).toContain(
      '<https://docs.sentry.io/index.md>; rel="alternate"; type="text/markdown"'
    );
  });
});

describe('wantsMarkdownViaAccept: text/plain no longer triggers markdown', () => {
  it('does not serve markdown for Accept: application/json, text/plain, */*', async () => {
    const {middleware} = await importMiddleware({});
    const req = new NextRequest(
      new URL('/platforms/apple/cocoa/', 'http://localhost:3000'),
      {
        headers: {Accept: 'application/json, text/plain, */*'},
      }
    );
    const res = middleware(req);
    // Should not rewrite to .md — Next rewrite changes the URL; a plain next() keeps it
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('still serves markdown for explicit text/markdown Accept header', async () => {
    const {middleware} = await importMiddleware({});
    const req = new NextRequest(
      new URL('/platforms/apple/cocoa/', 'http://localhost:3000'),
      {
        headers: {Accept: 'text/markdown'},
      }
    );
    const res = middleware(req);
    // A rewrite to .md will set x-middleware-rewrite
    expect(res.headers.get('x-middleware-rewrite')).toContain('.md');
  });
});

describe('content negotiation on page URLs', () => {
  function pageRequest(headers: Record<string, string>): NextRequest {
    return new NextRequest(new URL('/platforms/apple/cocoa/', 'http://localhost:3000'), {
      headers,
    });
  }

  it('serves Markdown to an AI agent on an API reference page', async () => {
    const {middleware} = await importMiddleware({});
    const req = new NextRequest(new URL('/api/auth/', 'http://localhost:3000'), {
      headers: {'user-agent': 'Mozilla/5.0 (compatible; ChatGPT-User/1.0)'},
    });
    const res = middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain('/api/auth.md');
  });

  it('serves Markdown with Vary and canonical headers', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(pageRequest({Accept: 'text/markdown, text/html, */*'}));
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/platforms/apple/cocoa.md'
    );
    expect(res.headers.get('Vary')).toBe('Accept, User-Agent');
    expect(res.headers.get('Link')).toBe(
      '<https://docs.sentry.io/platforms/apple/cocoa/>; rel="canonical", ' +
        '<https://docs.sentry.io/llms.txt>; rel="describedby"'
    );
  });

  it('serves HTML when the client ranks HTML above Markdown', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(pageRequest({Accept: 'text/html, text/markdown;q=0.9'}));
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('serves Markdown to a recognized AI agent with no format preference', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(pageRequest({'User-Agent': 'Claude-User', Accept: '*/*'}));
    expect(res.headers.get('x-middleware-rewrite')).toContain('.md');
  });

  // The headers middleware sees: Next.js strips `RSC` before middleware runs.
  it.each([
    ['opens a page', 'text/html,*/*;q=0.8', 'document', 'navigate'],
    ['follows a link', '*/*', 'empty', 'cors'],
  ])(
    'serves the page, not Markdown, when an in-app browser %s',
    async (_, accept, dest, mode) => {
      const {middleware} = await importMiddleware({});
      const res = middleware(
        pageRequest({
          'User-Agent':
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.5.0 Chrome/136.0.0.0 Safari/537.36',
          Accept: accept,
          'Sec-Fetch-Dest': dest,
          'Sec-Fetch-Mode': mode,
        })
      );
      expect(res.headers.get('x-middleware-rewrite')).toBeNull();
    }
  );

  it.each([
    [
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
      {},
    ],
    [
      'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
      {'Sec-Fetch-Dest': 'document', 'Sec-Fetch-Mode': 'navigate'},
    ],
  ])('serves HTML to %s when it asks for HTML', async (userAgent, secFetch) => {
    const {middleware} = await importMiddleware({});
    const res = middleware(
      pageRequest({
        'User-Agent': userAgent,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        ...secFetch,
      })
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it('serves Markdown for ?format=md even when the client asks for HTML', async () => {
    const {middleware} = await importMiddleware({});
    const req = new NextRequest(
      new URL('/platforms/apple/cocoa/?format=md', 'http://localhost:3000'),
      {headers: {Accept: 'text/html,application/xhtml+xml,*/*;q=0.8'}}
    );
    const res = middleware(req);
    expect(res.headers.get('x-middleware-rewrite')).toContain(
      '/platforms/apple/cocoa.md'
    );
  });

  it.each([
    // Agents docs adds to the shared list
    'Mozilla/5.0 (compatible; Devin/1.0; +https://devin.ai)',
    'opencode/1.0.0',
    'Mozilla/5.0 (compatible; Google-Gemini-CLI/0.1)',
    'kagi-fetcher/1.0',
    // Agents from the shared list
    'MistralAI-User/1.0 (+https://docs.mistral.ai/robots)',
    'Claude-User (claude-code/2.0.0; +https://support.anthropic.com/)',
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.2; +https://openai.com/gptbot)',
  ])(
    'serves Markdown to a known agent that names neither format: %s',
    async userAgent => {
      const {middleware} = await importMiddleware({});
      const res = middleware(pageRequest({'User-Agent': userAgent, Accept: '*/*'}));
      expect(res.headers.get('x-middleware-rewrite')).toContain('.md');
    }
  );

  it('serves HTML to an added agent that asks for HTML', async () => {
    const {middleware} = await importMiddleware({});
    const res = middleware(
      pageRequest({
        'User-Agent': 'Mozilla/5.0 (compatible; Devin/1.0; +https://devin.ai)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      })
    );
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it.each([
    // A crawler from the ai-robots-txt list that isn't added
    'Mozilla/5.0 (Linux; Android 7.0;) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; PetalBot;+https://webmaster.petalsearch.com/site/petalbot)',
    // Traditional search and link-preview bots
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15 (Applebot/0.1)',
    'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
    'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    // VS Code, which ai-robots-txt lists as `Code`
    'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.95.0 Chrome/128.0 Electron/32.2.1 Safari/537.36',
    // The Cursor desktop app's built-in browser
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Cursor/3.32.4 Chrome/138.0.7204.251 Electron/37.7.0 Safari/537.36',
  ])('serves HTML to a user agent that is not a known agent: %s', async userAgent => {
    const {middleware} = await importMiddleware({});
    const res = middleware(pageRequest({'User-Agent': userAgent, Accept: '*/*'}));
    expect(res.headers.get('x-middleware-rewrite')).toBeNull();
  });

  it.each([
    [
      {'User-Agent': 'Claude-User/1.0', Accept: '*/*'},
      {detection_method: 'agent', agent: 'claude-user', agent_kind: 'user-fetcher'},
    ],
    [
      {'User-Agent': 'Devin/1.0', Accept: '*/*'},
      {detection_method: 'agent', agent: 'devin', agent_kind: 'user-fetcher'},
    ],
    [{'User-Agent': 'curl/8.7.1', Accept: 'text/markdown'}, {detection_method: 'accept'}],
  ])('counts a Markdown response: %o', async (headers, attributes) => {
    const {middleware} = await importMiddleware({});
    const Sentry = await import('@sentry/nextjs');
    const count = vi.spyOn(Sentry.metrics, 'count');
    middleware(pageRequest(headers));
    expect(count).toHaveBeenCalledWith('docs.markdown.served', 1, {attributes});
    count.mockRestore();
  });

  it('does not count an HTML response as Markdown', async () => {
    const {middleware} = await importMiddleware({});
    const Sentry = await import('@sentry/nextjs');
    const count = vi.spyOn(Sentry.metrics, 'count');
    middleware(
      pageRequest({'User-Agent': 'Mozilla/5.0 Chrome/130.0', Accept: 'text/html'})
    );
    expect(count).not.toHaveBeenCalledWith('docs.markdown.served', 1, expect.anything());
    count.mockRestore();
  });
});

describe('reporting page views to Profound', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  const CHROME =
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
  const CHATGPT_USER =
    'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot';

  async function visit(
    userAgent: string,
    {
      path = '/platforms/apple/cocoa/',
      env = {VERCEL_ENV: 'production', PROFOUND_LOG_TOKEN: 'test-token'},
      headers = {},
    }: {
      env?: Record<string, string>;
      headers?: Record<string, string>;
      path?: string;
    } = {}
  ) {
    const {middleware} = await importMiddleware({});
    for (const [key, value] of Object.entries(env)) {
      vi.stubEnv(key, value);
    }
    const fetchMock = vi.fn().mockResolvedValue(Response.json({}));
    vi.stubGlobal('fetch', fetchMock);
    const waitUntil = vi.fn();
    middleware(
      new NextRequest(`https://docs.sentry.io${path}`, {
        headers: {
          'User-Agent': userAgent,
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'x-real-ip': '203.0.113.7',
          // Docs has no proxy, so this comes from the client and must be ignored.
          'x-sentry-connecting-ip': '8.8.8.8',
          ...headers,
        },
      }),
      {waitUntil} as unknown as NextFetchEvent
    );
    await Promise.all(waitUntil.mock.calls.map(([promise]) => promise));
    const entries = fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body)[0]);
    return {fetchMock, waitUntil, entries};
  }

  it('reports a person reading a page as background work', async () => {
    const {fetchMock, waitUntil} = await visit(CHROME);

    expect(waitUntil).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://artemis.api.tryprofound.com/v1/logs/custom');
    expect(init.headers['x-api-key']).toBe('test-token');
    expect(JSON.parse(init.body)).toEqual([
      {
        timestamp: expect.any(String),
        method: 'GET',
        host: 'docs.sentry.io',
        path: '/platforms/apple/cocoa/',
        status_code: 200,
        ip: '203.0.113.7',
        user_agent: CHROME,
      },
    ]);
  });

  it.each([
    ['an AI agent that gets HTML', CHATGPT_USER, '/platforms/apple/cocoa/'],
    ['an API reference page', CHATGPT_USER, '/api/auth/'],
    ['a direct .md URL', CHATGPT_USER, '/platforms/apple/cocoa.md'],
    ['llms.txt', CHATGPT_USER, '/llms.txt'],
    [
      'the Claude desktop app',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Claude/1.5.0 Chrome/131.0.0.0 Electron/33.0.0 Safari/537.36',
      '/platforms/apple/cocoa/',
    ],
    [
      'Googlebot',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      '/platforms/apple/cocoa/',
    ],
  ])('reports %s', async (_name, userAgent, path) => {
    const {entries} = await visit(userAgent, {path});
    expect(entries).toEqual([expect.objectContaining({path, status_code: 200})]);
  });

  it('reports a versioned guide page', async () => {
    // Versioned pages have no trailing slash.
    const path = '/platforms/javascript/guides/aws-lambda/install/npm__v9.x';
    const {entries} = await visit(CHROME, {path});
    expect(entries).toEqual([expect.objectContaining({path})]);
  });

  it('reports a redirected page with the redirect status', async () => {
    const {entries} = await visit(CHROME, {path: '/product/sentry-basics/sampling/'});
    expect(entries).toEqual([
      expect.objectContaining({
        path: '/product/sentry-basics/sampling/',
        status_code: 301,
      }),
    ]);
  });

  it.each([
    ['a data file', CHATGPT_USER, {path: '/_platforms/javascript.json'}],
    ['robots.txt', CHATGPT_USER, {path: '/robots.txt'}],
    // Next.js deletes the router headers before middleware, so a router
    // prefetch of a link on screen arrives as a plain browser fetch().
    [
      'a router prefetch',
      CHROME,
      {headers: {'Sec-Fetch-Dest': 'empty', 'Sec-Fetch-Mode': 'cors'}},
    ],
    [
      'a preview deployment',
      CHROME,
      {env: {VERCEL_ENV: 'preview', PROFOUND_LOG_TOKEN: 'test-token'}},
    ],
    [
      'a deployment without a token',
      CHROME,
      {env: {VERCEL_ENV: 'production', PROFOUND_LOG_TOKEN: ''}},
    ],
  ])('reports nothing for %s', async (_name, userAgent, options) => {
    const {fetchMock} = await visit(userAgent, options);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('middleware matcher', () => {
  it.each([
    ['/api/auth/', true],
    ['/api/ip-ranges', false],
  ])('%s runs the middleware: %s', async (path, expected) => {
    const {config} = await importMiddleware({});
    expect(
      unstable_doesMiddlewareMatch({config, url: `https://docs.sentry.io${path}`})
    ).toBe(expected);
  });
});
