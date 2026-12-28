import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Moves the game's code and styles from the head to the end of the page. They are nearly all of the file, and a browser
 * shows nothing that comes after them until they have arrived, so the loading screen has to come first.
 */
const gameLast = (): Plugin => ({
  name: 'game-last',
  enforce: 'post',
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const page = bundle['index.html'];
      if (page?.type !== 'asset') return;
      let html = String(page.source);
      const cut = (from: string, to: string) => {
        const start = html.indexOf(from);
        const end = html.indexOf(to, start) + to.length;
        if (start < 0 || start > html.indexOf('</head>') || end < to.length) this.error(`No ${from} in the head to move`);
        const part = html.slice(start, end);
        html = html.slice(0, start) + html.slice(end);
        return part;
      };
      const code = cut('<script type="module"', '</script>');
      const styles = cut('<style rel="stylesheet"', '</style>');
      const end = html.lastIndexOf('</body>');
      page.source = `${html.slice(0, end)}${styles}\n${code}\n${html.slice(end)}`;
    },
  },
});

// One self-contained HTML file: it can be shared as a page now and packaged with Capacitor later.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), gameLast()],
});
