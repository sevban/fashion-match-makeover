import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// One self-contained HTML file: it can be shared as a page now and packaged with Capacitor later.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
});
