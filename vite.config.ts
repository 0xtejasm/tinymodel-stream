import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import solid from 'vite-plugin-solid';

/**
 * Vite preview does not resolve `/tasks/redact-pdf` to
 * `dist/tasks/redact-pdf.html` (its sirv config has no extensions). Cloudflare
 * Assets does, so the preview must too or the verification is testing a shell
 * the production edge never serves.
 */
function cleanRoutePreview(): Plugin {
  return {
    name: 'clean-route-preview',
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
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
        if (existsSync(resolve('dist', `.${decoded}.html`))) {
          request.url = `${pathname}.html${query ? `?${query}` : ''}`;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [solid(), cleanRoutePreview()],
});
