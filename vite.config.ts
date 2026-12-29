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

const STORY = /\/src\/story\/(pictures|endings)\/[^/]+$/;

/**
 * Keeps the story's pictures and videos as files beside the page, in `story/`. There will be hundreds, so they load one by one
 * as they are needed. Everything else is built into the page.
 */
const storyApart = (): Plugin => ({
  name: 'story-apart',
  enforce: 'post',
  config: (config) => {
    config.build!.assetsInlineLimit = (file) => !STORY.test(file.split('\\').join('/'));
  },
});

// One HTML file with the story's pictures beside it: it can be shared as a page now and packaged with Capacitor later.
export default defineConfig({
  base: './',
  plugins: [viteSingleFile(), storyApart(), gameLast()],
  build: {
    rolldownOptions: {
      output: {
        assetFileNames: ({ originalFileNames }) => {
          const folder = originalFileNames.map((name) => STORY.exec(`/${name}`)?.[1]).find(Boolean);
          return folder ? `story/${folder}/[name][extname]` : '[name]-[hash][extname]';
        },
      },
    },
  },
  experimental: {
    // A plain address beside the page, because the code is inside the page.
    renderBuiltUrl: (file, { hostType }) => (hostType === 'js' && file.startsWith('story/') ? { runtime: JSON.stringify(file) } : { relative: true }),
  },
});
