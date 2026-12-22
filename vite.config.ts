import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import solid from 'vite-plugin-solid';

/**
 * Vite preview does not resolve `/tasks/redact-pdf` to
 * `dist/tasks/redact-pdf.html` (its sirv config has no extensions), and its SPA
 * fallback answers 200 for every unknown path. Cloudflare Assets resolves the
 * clean route and serves `404.html` with a 404 status, so the preview must too
 * or the verification is testing a shell the production edge never serves.
 */
function cleanRoutePreview(): Plugin {
  let notFoundHtml: string | null = null;
  return {
    name: 'clean-route-preview',
    configurePreviewServer(server) {
      server.middlewares.use((request, response, next) => {
        const original = request.url ?? '/';
        const [pathname, query] = original.split('?');
        if (
          !pathname ||
          pathname === '/' ||
          pathname.startsWith('/assets/') ||
          pathname.startsWith('/@')
        ) {
          next();
          return;
        }
        let decoded = pathname;
        try {
          decoded = decodeURIComponent(pathname);
        } catch {
          // Keep the raw path; the static handler will decide.
        }

        // Old top-level pages became one chat page. The Worker answers these
        // with a 301 in production; mirror that here so preview tests the same
        // contract instead of a missing file.
        if (/^\/(?:playground|pdf|tasks(?:\/.*)?)\/?$/.test(pathname)) {
          response.writeHead(301, { Location: `/${query ? `?${query}` : ''}` });
          response.end();
          return;
        }

        const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
        const normalizedDecoded = decoded.length > 1 ? decoded.replace(/\/+$/, '') : decoded;
        if (normalized !== pathname) {
          if (existsSync(resolve('dist', `.${normalizedDecoded}.html`))) {
            response.writeHead(308, { Location: `${normalized}${query ? `?${query}` : ''}` });
            response.end();
            return;
          }
        }

        if (existsSync(resolve('dist', `.${normalizedDecoded}.html`))) {
          request.url = `${normalized}.html${query ? `?${query}` : ''}`;
          next();
          return;
        }

        const lastSegment = pathname.split('/').pop() ?? '';
        if (lastSegment.includes('.')) {
          next();
          return;
        }

        notFoundHtml ??= readFileSync(resolve('dist/404.html'), 'utf8');
        response.statusCode = 404;
        response.setHeader('Content-Type', 'text/html; charset=utf-8');
        response.end(notFoundHtml);
      });
    },
  };
}

export default defineConfig({
  plugins: [solid(), cleanRoutePreview()],
});
