import { defineConfig, type Plugin } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

/** `vite preview` sends the same headers as vercel.json, so E2E runs under the production CSP. */
function vercelHeaders(): Record<string, string> {
  const config = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
    headers: { headers: { key: string; value: string }[] }[];
  };
  return Object.fromEntries(config.headers.flatMap((rule) => rule.headers.map((h) => [h.key, h.value])));
}

/**
 * js-aruco2 is CommonJS that publishes through `this.AR` and `this.CV`. A bundler turns the
 * top-level `this` into `undefined`, so the exports vanish. Rewrite those three lines to `exports`.
 */
function jsAruco2Exports(): Plugin {
  return {
    name: 'js-aruco2-exports',
    enforce: 'pre',
    transform(code, id) {
      const file = id.split('?')[0].replace(/\\/g, '/');
      if (file.endsWith('/js-aruco2/src/cv.js')) return code.replace('this.CV = CV;', 'exports.CV = CV;');
      if (file.endsWith('/js-aruco2/src/aruco.js')) {
        return code.replace("this.CV || require('./cv').CV", "require('./cv').CV").replace('this.AR = AR;', 'exports.AR = AR;');
      }
      return null;
    },
  };
}

export default defineConfig({
  plugins: [jsAruco2Exports(), react()],
  preview: { headers: vercelHeaders() },
  test: { environment: 'node', include: ['src/**/*.test.ts', 'tests/**/*.test.ts'] },
});
