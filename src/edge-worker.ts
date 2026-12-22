// Serve /assets/* from the R2 bucket that holds every build's hashed files.
//
// A Worker version only knows the static assets uploaded with it, so during a
// deploy one version's HTML can ask another version for a chunk it does not
// have. Cloudflare documents this as version skew. To remove it for the asset
// bundle, every build uploads its /assets files to R2 under a content-hashed
// key before `wrangler deploy`; this handler reads them by path, so every
// version can serve every build's files. `run_worker_first` sends only
// /assets/* here; every other path is still served as a static asset.
//
// Keep the key prefix stable. Changing it would recreate the skew for older
// documents, so it is a version-independent constant, not a build id.
interface R2ObjectBodyLike {
  body: ReadableStream | null;
  httpEtag: string;
  writeHttpMetadata(headers: Headers): void;
}

interface R2BucketLike {
  get(key: string): Promise<R2ObjectBodyLike | null>;
}

interface AssetsLike {
  fetch(request: Request): Promise<Response>;
}

interface Env {
  ASSETS: AssetsLike;
  ASSETS_R2: R2BucketLike;
}

const PREFIX = 'build';
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
// Old top-level pages became one chat page. Keep the shared links alive and
// keep the query (it can carry a model or a prompt).
const LEGACY_PAGE = /^\/(?:playground|pdf|tasks(?:\/.*)?)\/?$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (LEGACY_PAGE.test(url.pathname)) {
      const target = new URL('/', url);
      target.search = url.search;
      return Response.redirect(target.toString(), 301);
    }
    if (!url.pathname.startsWith('/assets/')) {
      return env.ASSETS.fetch(request);
    }
    // Only reads are served from R2. Anything else keeps the static binding's
    // own answer instead of pretending an object existed.
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return env.ASSETS.fetch(request);
    }

    const cache = (caches as unknown as { default: Cache }).default;
    const cached =
      request.method === 'GET' ? await cache.match(request).catch(() => undefined) : undefined;
    if (cached) return cached;

    let object: R2ObjectBodyLike | null = null;
    try {
      object = await env.ASSETS_R2.get(`${PREFIX}${url.pathname}`);
    } catch {
      // A transient R2 error must not take the bundle down. Falling back to the
      // version's own assets is the behaviour that existed before R2.
      object = null;
    }
    let response: Response;
    if (object) {
      const headers = new Headers();
      object.writeHttpMetadata(headers);
      headers.set('etag', object.httpEtag);
      headers.set('cache-control', CACHE_CONTROL);
      headers.set('x-content-type-options', 'nosniff');
      response = new Response(request.method === 'HEAD' ? null : object.body, { headers });
    } else {
      // The R2 upload is the normal path. If it failed, fall back to the
      // assets uploaded with this version, which is the old behaviour.
      response = await env.ASSETS.fetch(request);
    }

    if (response.ok && request.method === 'GET') {
      await cache.put(request, response.clone()).catch(() => {
        // A cache write is an optimisation; never fail the response for it.
      });
    }
    return response;
  },
};
