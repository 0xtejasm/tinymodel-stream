#!/usr/bin/env node
// Read the edge aggregates behind the funnel. No beacon, no cookie, no
// client-side counter: Cloudflare's GraphQL API is the only source.
//
//   CLOUDFLARE_API_TOKEN=... npm run metrics
//   CLOUDFLARE_API_TOKEN=... npm run metrics -- --days 30 --json
//
// The script prints a snapshot; it never writes METRICS.md. A number reaches
// the docs only after a person reads it and dates it.
//
// The "engine parser" is the 23 MB liteparse wasm served from
// assets.tinymodel.stream. The 7 MB OCR model is fetched from huggingface.co
// and is not observable at this edge, so the parser count is the edge-visible
// half of the 30 MB engine. The ORT runtime is counted separately because the
// chat models load it too.
import { parseArgs } from 'node:util';

const { values } = parseArgs({
  options: {
    days: { type: 'string', default: '7' },
    json: { type: 'boolean', default: false },
  },
});

const days = Math.max(1, Math.min(90, Number(values.days) || 7));
const token = process.env.CLOUDFLARE_API_TOKEN;
if (!token) {
  console.error(
    'CLOUDFLARE_API_TOKEN is not set. Use a token with Zone Analytics read, then re-run.',
  );
  process.exit(2);
}

const API = 'https://api.cloudflare.com/client/v4';

async function cf(path, init) {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });
  const body = await response.json();
  if (!response.ok || body.success === false) {
    throw new Error(`${path}: ${JSON.stringify(body.errors ?? body)}`);
  }
  return body;
}

async function resolveZone() {
  if (process.env.CLOUDFLARE_ZONE_ID) return process.env.CLOUDFLARE_ZONE_ID;
  const body = await cf('/zones?name=tinymodel.stream');
  const zone = body.result?.[0];
  if (!zone) throw new Error('zone tinymodel.stream not found for this token');
  return zone.id;
}

async function graphql(query) {
  const body = await cf('/graphql', { method: 'POST', body: JSON.stringify({ query }) });
  if (body.errors?.length) {
    throw new Error(body.errors.map((error) => error.message).join('; '));
  }
  return body.data;
}

const zoneId = await resolveZone();
const to = new Date();
const from = new Date(to.getTime() - days * 86_400_000);
const iso = (date) => date.toISOString().replace(/\.\d{3}Z$/, 'Z');

const query = `
  query {
    viewer {
      zones(filter: { zoneTag: "${zoneId}" }) {
        httpRequestsAdaptiveGroups(
          limit: 10000
          filter: { datetime_geq: "${iso(from)}", datetime_leq: "${iso(to)}" }
          orderBy: [count_DESC]
        ) {
          count
          dimensions { clientRequestPath edgeResponseStatus }
          sum { edgeResponseBytes }
        }
      }
    }
  }
`;

const data = await graphql(query);
const rows = data.viewer?.zones?.[0]?.httpRequestsAdaptiveGroups ?? [];

const ASSET_EXTENSIONS = /\.(js|css|woff2|png|svg|xml|json|webmanifest|wasm|mjs|map|ico|txt)$/i;
const isEngineParser = (path) => /\/liteparse_wasm_bg-[^/]+\.wasm$/.test(path);
const isOrtRuntime = (path) => /\/ort-wasm-simd-threaded\.asyncify\.wasm$/.test(path);
const isRoute = (path) =>
  path.startsWith('/') &&
  !path.startsWith('/assets/') &&
  !path.startsWith('/ort/') &&
  !path.startsWith('/cdn-cgi/') &&
  !ASSET_EXTENSIONS.test(path);

const routeCounts = new Map();
let sampledRequests = 0;
let parserDownloads = 0;
let parserBytes = 0;
let runtimeLoads = 0;
let runtimeBytes = 0;

for (const row of rows) {
  const path = row.dimensions.clientRequestPath ?? '';
  const status = row.dimensions.edgeResponseStatus;
  const count = row.count;
  const bytes = row.sum.edgeResponseBytes ?? 0;
  sampledRequests += count;
  if (status === 200 && isEngineParser(path)) {
    parserDownloads += count;
    parserBytes += bytes;
  }
  if (status === 200 && isOrtRuntime(path)) {
    runtimeLoads += count;
    runtimeBytes += bytes;
  }
  if (isRoute(path)) {
    routeCounts.set(path, (routeCounts.get(path) ?? 0) + count);
  }
}

const routes = [...routeCounts.entries()]
  .sort((a, b) => b[1] - a[1])
  .slice(0, 15)
  .map(([path, requests]) => ({ path, requests }));

const snapshot = {
  zone: 'tinymodel.stream',
  window: { from: iso(from), to: iso(to), days },
  sampledRequests,
  engineParser: { downloads: parserDownloads, bytes: parserBytes },
  ortRuntime: { loads: runtimeLoads, bytes: runtimeBytes },
  routes,
  searchConsole: 'not connected; impressions, clicks and queries are unavailable',
};

if (values.json) {
  console.log(JSON.stringify(snapshot, null, 2));
  process.exit(0);
}

const mb = (bytes) => `${(bytes / 1_000_000).toFixed(1)} MB`;
const now = (date) => date.toISOString().slice(0, 10);

console.log(`tinymodel.stream — edge snapshot (${now(from)} → ${now(to)}, ${days}d)`);
console.log(`Sampled requests:                  ${sampledRequests.toLocaleString('en-US')}`);
console.log(`Engine parser 200s (23 MB wasm):   ${parserDownloads.toLocaleString('en-US')}`);
console.log(`Engine parser egress:              ${mb(parserBytes)}`);
console.log(`ORT runtime 200s (26.9 MB wasm):   ${runtimeLoads.toLocaleString('en-US')}`);
console.log(`ORT runtime egress:                ${mb(runtimeBytes)}`);
console.log('Top routes:');
for (const route of routes) {
  console.log(`  ${String(route.requests).padStart(5)}  ${route.path}`);
}
console.log('Search Console:                    not connected; impressions, clicks and queries are unavailable');
