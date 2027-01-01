import { plumb } from '@unlocalhosted/react-plumber/vite';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin, UserConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

type OnWarn = NonNullable<NonNullable<NonNullable<UserConfig['build']>['rollupOptions']>['onwarn']>;

const pkg = (p: string) => fileURLToPath(new URL(`../../packages/metalui/${p}`, import.meta.url));

/* The repository's star count, read once when the site is built so every visitor sees a number even
 * when GitHub's anonymous API limit is spent on their address; the page refreshes it live when it can.
 * It is a file of its own, stars.json: inside the code it gave every page another name in each build.
 * Any failure ships null and the page's live read fills it in. */
async function githubStars(): Promise<number | null> {
  try {
    const r = await fetch('https://api.github.com/repos/vijayksingh/metalui', { headers: { Accept: 'application/vnd.github+json' }, signal: AbortSignal.timeout(4000) });
    const repo = r.ok ? await r.json() : null;
    return typeof repo?.stargazers_count === 'number' ? repo.stargazers_count : null;
  } catch {
    return null;
  }
}

const stars = (): Plugin => ({
  name: 'metalui-stars',
  apply: 'build',
  async generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'stars.json', source: JSON.stringify({ count: await githubStars() }) });
  },
});

export default defineConfig(() => ({
  // React Plumber on the dev server (Alt+B); the browser tests run without it (playwright.config.ts)
  plugins: [...(process.env.METALUI_E2E ? [] : [plumb()]), react(), tailwindcss(), stars()],
  // The library's generated registry, icons and agent docs are served as the site's static files.
  publicDir: pkg('public'),
  resolve: {
    // Work against the library source, so edits show up without a package build.
    alias: [
      { find: /^@unlocalhosted\/metalui\/icons$/, replacement: pkg('src/icons.ts') },
      { find: /^@unlocalhosted\/metalui\/icons\/life$/, replacement: pkg('src/icons-life.ts') },
      { find: /^@unlocalhosted\/metalui\/icons\/frosted$/, replacement: pkg('src/icons-frosted.ts') },
      { find: /^@unlocalhosted\/metalui\/sound$/, replacement: pkg('src/sound.ts') },
      { find: /^@unlocalhosted\/metalui\/(tokens|theme)\.css$/, replacement: pkg('src/components/$1.css') },
      { find: /^@unlocalhosted\/metalui$/, replacement: pkg('src/index.ts') },
    ],
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      // The async config loses contextual types here; take the handler's type from Vite itself.
      onwarn: ((warning, warn) => {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE' || warning.code === 'SOURCEMAP_ERROR') return;
        warn(warning);
      }) satisfies OnWarn,
    },
  },
}));
