export type Framework = {
  /** Guide slug, e.g. `express` for `/platforms/javascript/guides/express/`. */
  key: string;
  title: string;
};

const EXPRESS: Framework = {key: 'express', title: 'Express'};
const FASTIFY: Framework = {key: 'fastify', title: 'Fastify'};
const KOA: Framework = {key: 'koa', title: 'Koa'};
const HAPI: Framework = {key: 'hapi', title: 'Hapi'};
const HONO: Framework = {key: 'hono', title: 'Hono'};

/** A framework with its own Sentry SDK. The selector opens its guide instead of swapping snippets. */
export type FrameworkGuide = {
  /** Platform icon key, e.g. `javascript-astro`. */
  icon: string;
  title: string;
  url: string;
};

/**
 * `slug` is the page path below `/platforms/javascript/guides/`. The icon defaults to the
 * one of the guide in the first segment of `slug`.
 */
const guide = (
  title: string,
  slug: string,
  icon = `javascript-${slug.split('/')[0]}`
): FrameworkGuide => ({
  icon,
  title,
  url: `/platforms/javascript/guides/${slug}/`,
});

export type Runtime = {
  /** Frameworks selectable on the runtime's getting started page. */
  frameworks: Framework[];
  /** Frameworks with their own Sentry SDK that the selector links to. */
  frameworkGuides?: FrameworkGuide[];
  /**
   * Agent frameworks that the selector links to in the "Agent frameworks" group. Each URL is
   * the framework's quick start for this runtime.
   */
  agentGuides?: FrameworkGuide[];
  /**
   * `<PlatformContent switchable />` include paths on the runtime's getting started page.
   * Each one is pre-built per framework as a static JSON file that the page loads on demand.
   */
  includePaths: string[];
  title: string;
};

/**
 * Runtime guides (keyed by guide slug) that have a framework selector on their getting started
 * page. `browser` is the Browser JavaScript page at `/platforms/javascript/`.
 */
export const RUNTIMES: Record<string, Runtime> = {
  browser: {
    title: 'Browser JavaScript',
    frameworks: [],
    frameworkGuides: [
      guide('Angular', 'angular'),
      guide('Astro', 'astro'),
      guide('Ember', 'ember'),
      guide('Gatsby', 'gatsby'),
      guide('Next.js', 'nextjs'),
      guide('Nuxt', 'nuxt'),
      guide('React', 'react'),
      guide('React Router', 'react-router'),
      guide('Remix', 'remix'),
      guide('Solid', 'solid'),
      guide('SolidStart', 'solidstart'),
      guide('Svelte', 'svelte'),
      guide('SvelteKit', 'sveltekit'),
      guide('TanStack Start', 'tanstackstart-react'),
      guide('Vue', 'vue'),
    ],
    includePaths: [],
  },
  node: {
    title: 'Node.js',
    frameworks: [EXPRESS, FASTIFY, KOA, HAPI, HONO],
    frameworkGuides: [
      guide('Astro', 'astro'),
      guide('NestJS', 'nestjs'),
      guide('Next.js', 'nextjs'),
      guide('Nitro', 'nitro'),
      guide('Nuxt', 'nuxt'),
      guide('React Router', 'react-router'),
      guide('Remix', 'remix'),
      guide('SolidStart', 'solidstart'),
      guide('SvelteKit', 'sveltekit'),
      guide('TanStack Start', 'tanstackstart-react'),
      guide('Void', 'void/manual-setup/node'),
    ],
    agentGuides: [
      guide('Eve', 'eve'),
      guide('Flue', 'flue'),
      guide('Mastra', 'mastra'),
      guide('Pi Durable', 'pi-durable'),
    ],
    includePaths: [
      'getting-started-prerequisites',
      'getting-started-install',
      'getting-started-config',
      'getting-started-capture-errors',
      'getting-started-sourcemaps-short-version',
      'getting-started-data-collection',
      'getting-started-verify',
    ],
  },
  bun: {
    title: 'Bun',
    frameworks: [EXPRESS, FASTIFY, KOA, HAPI, HONO],
    frameworkGuides: [
      guide('Elysia', 'elysia'),
      guide('Next.js', 'nextjs/manual-setup/bun'),
      guide('React Router', 'react-router/manual-setup/bun'),
      guide('Void', 'void/manual-setup/bun'),
    ],
    agentGuides: [guide('Pi Durable', 'pi-durable/manual-setup/bun')],
    includePaths: ['getting-started-verify-issues-tracing'],
  },
  deno: {
    title: 'Deno',
    frameworks: [EXPRESS, FASTIFY, KOA, HAPI, HONO],
    frameworkGuides: [
      guide('Next.js', 'nextjs/manual-setup/deno'),
      guide('React Router', 'react-router/manual-setup/deno'),
      guide('Void', 'void/manual-setup/deno'),
    ],
    agentGuides: [guide('Pi Durable', 'pi-durable/manual-setup/deno')],
    includePaths: ['getting-started-verify-issues-tracing'],
  },
  cloudflare: {
    title: 'Cloudflare Workers',
    frameworks: [EXPRESS, HONO],
    frameworkGuides: [
      guide('Astro', 'astro/manual-setup/cloudflare'),
      guide('Hydrogen', 'react-router/hydrogen', 'javascript-hydrogen'),
      guide('Next.js', 'nextjs/manual-setup/cloudflare'),
      guide('Nuxt', 'nuxt/manual-setup/cloudflare'),
      guide('React Router', 'react-router/manual-setup/cloudflare'),
      guide('Remix', 'remix/manual-setup/cloudflare'),
      guide('SvelteKit', 'sveltekit/manual-setup/cloudflare'),
      guide('TanStack Start', 'tanstackstart-react/manual-setup/cloudflare'),
      guide('Void', 'void'),
    ],
    agentGuides: [
      guide('Flue', 'flue/manual-setup/cloudflare'),
      guide('Mastra', 'mastra/manual-setup/cloudflare'),
      guide('Pi Durable', 'pi-durable/manual-setup/cloudflare'),
    ],
    includePaths: [
      'getting-started-verify-issues-tracing',
      'getting-started-worker-entry',
    ],
  },
};

export const FRAMEWORK_QUERY_PARAM = 'framework';

/** The serialized form of a `<PlatformContent>` include, served by the platform-content API route. */
export type PlatformContentPayload = {
  /** Whether the content differs from what the runtime's page shows without a framework. */
  changed: boolean;
  /** Compiled MDX of the resolved include, or `null` if there is no content for it. */
  code: string | null;
  /** Compiled MDX of nested `<Include name="...">` files, keyed by name. */
  includes: Record<string, string>;
  /** Compiled MDX of nested `<PlatformContent includePath="...">` files, keyed by include path. */
  platformContents: Record<string, string | null>;
};

export function platformContentUrl(
  platform: string,
  runtime: string,
  framework: string,
  includePath: string
) {
  return `/api/platform-content/${platform}/${runtime}/${framework}/${includePath}/`;
}
