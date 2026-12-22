// The edge asset router, tested without a deploy.
//
// `src/edge-worker.ts` serves /assets/* from R2 so a document can outlive the
// Worker version that built it. The live suite only proves the happy path;
// these fake environments prove the branches: a hit, an R2 miss falling back to
// the version's own assets, an R2 error doing the same, a non-GET request, a
// HEAD, and a repeated GET served from the cache.
//
//   node tests/edge-worker.mjs
//
// Node 24 imports the TypeScript file directly; its interfaces are erased.
import worker from '../src/edge-worker.ts';
import { eq, includes, finish } from './lib.mjs';

const ORIGIN = 'https://tinymodel.stream';

function hitObject(body = 'console.log("asset")', type = 'text/javascript; charset=utf-8') {
  return {
    body: new Blob([body]).stream(),
    httpEtag: '"asset-etag"',
    writeHttpMetadata(headers) {
      headers.set('content-type', type);
    },
  };
}

function fakeAssets(fallback) {
  const calls = [];
  return {
    calls,
    fetch: async (request) => {
      calls.push(`${request.method} ${new URL(request.url).pathname}`);
      return fallback(request);
    },
  };
}

function fakeBucket(get) {
  const calls = [];
  return {
    calls,
    get: async (key) => {
      calls.push(key);
      return get(key);
    },
  };
}

function fakeCache({ putFails = false } = {}) {
  const store = new Map();
  const calls = { match: 0, put: 0 };
  return {
    calls,
    api: {
      async match(request) {
        calls.match += 1;
        return store.get(request.url);
      },
      async put(request, response) {
        calls.put += 1;
        if (putFails) throw new Error('cache write failed');
        store.set(request.url, response);
      },
    },
  };
}

const installCache = (cache) => {
  globalThis.caches = { default: cache.api };
};

const fromAssets = () =>
  new Response('from static assets', { status: 200, headers: { 'x-from': 'assets' } });

/* ---------- a stored object is served with the headers we promise ---------- */

{
  const cache = fakeCache();
  installCache(cache);
  const bucket = fakeBucket(async () => hitObject());
  const assets = fakeAssets(fromAssets);
  const response = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), {
    ASSETS: assets,
    ASSETS_R2: bucket,
  });
  eq('edge: a stored asset answers 200', response.status, 200);
  eq('edge: the object body is served', await response.text(), 'console.log("asset")');
  eq(
    'edge: the object content type is preserved',
    response.headers.get('content-type'),
    'text/javascript; charset=utf-8',
  );
  eq(
    'edge: the response is immutable',
    response.headers.get('cache-control'),
    'public, max-age=31536000, immutable',
  );
  eq('edge: the response is nosniff', response.headers.get('x-content-type-options'), 'nosniff');
  eq('edge: the etag comes from R2', response.headers.get('etag'), '"asset-etag"');
  eq('edge: the key keeps the stable prefix', bucket.calls, ['build/assets/index-a1b2.js']);
  eq('edge: a successful GET is cached', cache.calls.put, 1);
  eq('edge: the static binding is not called on a hit', assets.calls, []);
}

/* ---------- a second GET for the same URL is served from the cache ---------- */

{
  const cache = fakeCache();
  installCache(cache);
  const bucket = fakeBucket(async () => hitObject());
  const env = { ASSETS: fakeAssets(fromAssets), ASSETS_R2: bucket };
  const first = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), env);
  await first.text();
  const second = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), env);
  eq(
    'edge: a repeated GET is served from the cache',
    await second.text(),
    'console.log("asset")',
  );
  eq('edge: the cache avoids a second R2 read', bucket.calls.length, 1);
  eq('edge: the cache is asked both times', cache.calls.match, 2);
}

/* ---------- a missing or failing R2 keeps the pre-R2 behaviour ---------- */

{
  const cache = fakeCache();
  installCache(cache);
  const bucket = fakeBucket(async () => null);
  const response = await worker.fetch(new Request(`${ORIGIN}/assets/index-gone.js`), {
    ASSETS: fakeAssets(fromAssets),
    ASSETS_R2: bucket,
  });
  eq('edge: a missing object falls back to the version assets', response.headers.get('x-from'), 'assets');
  // The fallback bytes are correct for this content-hashed path, so caching a
  // 200 fallback is safe. A 404 fallback must not be cached.
  eq('edge: a 200 fallback may be cached', cache.calls.put, 1);

  const missing = await worker.fetch(new Request(`${ORIGIN}/assets/index-missing.js`), {
    ASSETS: fakeAssets(() => new Response('not found', { status: 404 })),
    ASSETS_R2: bucket,
  });
  eq('edge: a 404 fallback keeps the 404', missing.status, 404);
  eq('edge: a 404 fallback is not cached', cache.calls.put, 1);
}

{
  installCache(fakeCache());
  const bucket = fakeBucket(async () => {
    throw new Error('R2 unavailable');
  });
  const response = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), {
    ASSETS: fakeAssets(fromAssets),
    ASSETS_R2: bucket,
  });
  eq('edge: an R2 error falls back to the version assets', response.headers.get('x-from'), 'assets');
}

{
  installCache(fakeCache({ putFails: true }));
  const response = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), {
    ASSETS: fakeAssets(fromAssets),
    ASSETS_R2: fakeBucket(async () => hitObject()),
  });
  eq('edge: a failed cache write does not fail the response', response.status, 200);
  eq('edge: the body still arrives after a cache write failure', await response.text(), 'console.log("asset")');
}

{
  installCache({
    api: {
      async match() {
        throw new Error('cache read failed');
      },
      async put() {},
    },
  });
  const response = await worker.fetch(new Request(`${ORIGIN}/assets/index-a1b2.js`), {
    ASSETS: fakeAssets(fromAssets),
    ASSETS_R2: fakeBucket(async () => hitObject()),
  });
  eq('edge: a failed cache read does not fail the response', response.status, 200);
}

/* ---------- old top-level pages redirect to the chat ---------- */

{
  installCache(fakeCache());
  const bucket = fakeBucket(async () => hitObject());
  const assets = fakeAssets(fromAssets);
  const env = { ASSETS: assets, ASSETS_R2: bucket };

  for (const [path, target] of [
    ['/playground', '/'],
    ['/playground/', '/'],
    ['/pdf', '/'],
    ['/tasks', '/'],
    ['/tasks/redact-pdf', '/'],
    ['/playground?model=abc', '/?model=abc'],
  ]) {
    const response = await worker.fetch(new Request(`${ORIGIN}${path}`), env);
    eq(`edge: ${path} is a 301`, response.status, 301);
    eq(
      `edge: ${path} points at ${target}`,
      new URL(response.headers.get('location') ?? '', ORIGIN).pathname +
        new URL(response.headers.get('location') ?? '', ORIGIN).search,
      target,
    );
  }
  eq('edge: redirects never touch R2', bucket.calls, []);
  eq('edge: redirects never touch the static binding', assets.calls, []);
}

/* ---------- only GET and HEAD reach R2, and only /assets ---------- */

{
  installCache(fakeCache());
  const bucket = fakeBucket(async () => hitObject());
  const assets = fakeAssets(fromAssets);
  const env = { ASSETS: assets, ASSETS_R2: bucket };

  const page = await worker.fetch(new Request(`${ORIGIN}/cookbook`), env);
  eq('edge: a page path is served by the static binding', page.headers.get('x-from'), 'assets');
  eq('edge: a page path never reads R2', bucket.calls, []);
  eq('edge: the static binding sees the page request', assets.calls, ['GET /cookbook']);

  const post = await worker.fetch(
    new Request(`${ORIGIN}/assets/index-a1b2.js`, { method: 'POST', body: 'x' }),
    env,
  );
  eq('edge: a POST keeps the static binding answer', post.headers.get('x-from'), 'assets');
  eq('edge: a POST never reads R2', bucket.calls, []);

  const head = await worker.fetch(
    new Request(`${ORIGIN}/assets/index-a1b2.js`, { method: 'HEAD' }),
    env,
  );
  eq('edge: a HEAD answers 200 from R2', head.status, 200);
  eq('edge: a HEAD has no body', head.body, null);
  includes('edge: a HEAD still names the type', head.headers.get('content-type') ?? '', 'text/javascript');
}

finish();
