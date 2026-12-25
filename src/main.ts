import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/outfit/wght.css';
import './style.css';
import { Board } from './core/board';
import { load, store } from './storage';
import { loadTextures, pieceSvg } from './view/art';
import { BoardView } from './view/boardView';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const TIP = 'Swap to match three. Tap a special piece to use it.';

const saved = load();
let best = saved.best;
let board: Board;
let shown = 0;

function setScore(value: number) {
  shown = value;
  $('score').textContent = value.toLocaleString('en-US');
  if (value > best) best = value;
  $('best').textContent = best.toLocaleString('en-US');
}

let messageTimer = 0;
function say(text: string) {
  $('message').textContent = text;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => ($('message').textContent = TIP), 4000);
}

const view = new BoardView($('board'), {
  onScore: (points) => setScore(shown + points),
  onMessage: say,
  onSettled: () => {
    setScore(board.score);
    store({ best, board: board.save() });
  },
});

function begin(next: Board) {
  board = next;
  setScore(board.score);
  store({ best, board: board.save() });
  return view.show(board);
}

for (const el of document.querySelectorAll<HTMLElement>('[data-piece]')) {
  const [kind, special] = el.dataset.piece!.split(' ');
  el.innerHTML = pieceSvg(Number(kind), special as 'row' | 'box' | 'ball' | 'wings', 120);
}

// Starting over throws a score away, so it takes a second tap.
const restart = $<HTMLButtonElement>('restart');
let armed = 0;
const disarm = () => {
  clearTimeout(armed);
  armed = 0;
  restart.textContent = 'New game';
};
restart.addEventListener('click', () => {
  if (view.isBusy) return;
  if (!armed && board.score > 0) {
    restart.textContent = 'Start over?';
    armed = window.setTimeout(disarm, 3000);
    return;
  }
  disarm();
  void begin(new Board());
});
$('hint').addEventListener('click', () => view.showHint());

async function boot() {
  await Promise.all([
    loadTextures(),
    document.fonts.load('40px Shrikhand').catch(() => []),
    document.fonts.load('800 40px "Outfit Variable"').catch(() => []),
  ]);
  await view.start();
  $('loading').remove();
  for (const b of document.querySelectorAll('button')) b.disabled = false;
  await begin(new Board(Math.random, saved.board ?? undefined));
}

boot().catch((error) => {
  console.error(error);
  $('loading').textContent = 'The game could not start. It needs a browser with WebGL turned on.';
});
