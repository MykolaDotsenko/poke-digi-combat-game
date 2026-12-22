import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// The build is one self-contained index.html, so it can be opened or shared as a single file.
export default defineConfig({
  assetsInclude: ['**/*.glb', '**/*.glb.gz'],
  plugins: [viteSingleFile()],
  build: { target: 'es2022', chunkSizeWarningLimit: 6000 },
});
