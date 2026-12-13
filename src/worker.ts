/**
 * Worker entry: Astro handles every request; the cron trigger in wrangler.jsonc
 * runs the 24-month inquiry retention job once a day.
 *
 * The games moved to the iago studio site on 14 Dec 2026: every old /games address answers with a
 * permanent redirect to its page there, so Play listings, video descriptions and search results keep working.
 */
import { handle } from '@astrojs/cloudflare/handler';
import { purgeExpiredInquiries } from './lib/retention';

const IAGO = 'https://iago.ismailapps.com';
const GAMES: Record<string, string> = {
  '/games': '/games',
  '/games/yolk-post': '/games/yolkpost',
  '/games/yolk-post/privacy-policy': '/games/yolkpost/privacy',
  '/games/yolk-post/terms-and-conditions': '/games/yolkpost/terms',
  '/games/lamplight': '/games/lamplight',
  '/games/lamplight/privacy-policy': '/games/lamplight/privacy',
  '/games/lamplight/terms-and-conditions': '/games/lamplight/terms',
  '/games/down-the-mountain': '/games/down-the-mountain',
  '/games/down-the-mountain/privacy-policy': '/games/down-the-mountain/privacy',
  '/games/down-the-mountain/terms-and-conditions': '/games/down-the-mountain/terms',
};

/** The iago address for an old /games path (any other page under /games goes to the games list), else null. */
export function gamesRedirect(pathname: string): string | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path !== '/games' && !path.startsWith('/games/')) return null;
  return IAGO + (GAMES[path] ?? '/games');
}

export default {
  fetch(request, env, ctx) {
    const to = gamesRedirect(new URL(request.url).pathname);
    if (to) return Response.redirect(to, 301);
    return handle(request, env, ctx);
  },
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      purgeExpiredInquiries(env.DB).then(
        (n) => console.log(`retention: deleted ${n} inquiries older than 24 months`),
        (err: unknown) => console.error('retention: purge failed', err instanceof Error ? err.message : 'unknown'),
      ),
    );
  },
} satisfies ExportedHandler<Env>;
