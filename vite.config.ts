import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is index.html with all code and styles inside, and models and pictures as files beside it.
// They are loaded when a fight needs them, so the number of beasts and arenas does not slow the start.
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.gz'],
  plugins: [viteSingleFile({ useRecommendedBuildConfig: false })],
  experimental: {
    renderBuiltUrl: (name, { hostType }) =>
      hostType === 'js' ? { runtime: `new URL(${JSON.stringify(name)}, document.baseURI).href` } : { relative: true },
  },
  // Some tests play hundreds of whole matches, and the machine of the repository is slower than a desk.
  test: { testTimeout: 60000 },
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 6000,
    assetsInlineLimit: 0,
    cssCodeSplit: false,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
