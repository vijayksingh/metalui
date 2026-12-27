import { readdirSync } from 'node:fs';
import { defineConfig } from 'tsup';

// The icons live in packages/metalui/src and are published twice from there: inside @unlocalhosted/metalui, and here
// on their own. Nothing is copied into this folder, so there is one drawing of each icon to keep right.
const SRC = '../metalui/src';
const GLYPHS = `${SRC}/icons/frosted/glyphs`;
const PUBLIC = { index: `${SRC}/icons.ts`, life: `${SRC}/icons-life.ts`, frosted: `${SRC}/icons-frosted.ts` };
// Each frosted glyph is its own chunk, so importing one icon does not carry the set. The wrappers these entries make
// are removed after the build (scripts/build-icons-package.mjs); the chunks they share stay.
const glyphs = Object.fromEntries(readdirSync(GLYPHS).map((file) => [`glyphs/${file.replace(/\.ts$/, '')}`, `${GLYPHS}/${file}`]));

// createIcon(...) and React.forwardRef(...) at module level have no effects; say so, and a bundle keeps only what it uses.
const PURE = /(?<![\w.])(React\d*\.(?:forwardRef|createContext|memo|lazy)\()/g;

export default defineConfig({
  entry: { ...PUBLIC, ...glyphs },
  format: ['esm'],
  dts: { entry: PUBLIC },
  clean: true,
  external: ['react', 'react-dom', 'motion'],
  banner: { js: '"use client";' },
  plugins: [{ name: 'mark-pure', renderChunk(code, { path }) { return path.endsWith('.js') ? { code: code.replace(PURE, '/* @__PURE__ */ $1') } : null; } }],
});
