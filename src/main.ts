import '@fontsource/shrikhand/latin-400.css';
import '@fontsource-variable/outfit/wght.css';
import './style.css';
import { Run, progress } from './core/level';
import { LEVELS } from './core/levels';
import { load, store } from './storage';
import { $, VERBS, goalText, goalsHtml, mapHtml, starsHtml } from './ui';
import { loadTextures, pieceSvg } from './view/art';
import { BoardView } from './view/boardView';

const TIP = 'Swap to match three. Tap special pieces.';
const save = load();
const dialog = $<HTMLDialogElement>('dialog');
let run: Run | null = null;
/** Goal progress as shown, which follows the animation rather than the rules. */
let shown: number[] = [];

const view = new BoardView($('board'), {
  onTurn: (turn) => {
    run!.take(turn);
    showMoves();
  },
  onStep: (step) => {
    shown = run!.level.goals.map((goal, i) => Math.min(goal.count, shown[i] + progress(goal, step)));
    showGoals();
  },
  onMessage: say,
  onSettled: settled,
});

let messageTimer = 0;
function say(text: string) {
  $('message').textContent = text;
  clearTimeout(messageTimer);
  messageTimer = window.setTimeout(() => ($('message').textContent = run?.level.tip ?? TIP), 4000);
}

function showMoves() {
  $('moves').textContent = String(run!.movesLeft);
  $('moves').parentElement!.classList.toggle('few', run!.movesLeft <= 5);
}

function showGoals() {
  $('goals').innerHTML = goalsHtml(run!.level, shown);
}

function showMap() {
  document.body.dataset.screen = 'map';
  $('path').innerHTML = mapHtml(save.stars);
  // On a small screen the next level can be below the fold.
  $('path').querySelector('.next')?.scrollIntoView({ block: 'nearest' });
  const beaten = save.stars.length;
  $('progress').textContent =
    beaten === LEVELS.length ? 'Every level beaten. Replay any of them for more stars.' : `${beaten} of ${LEVELS.length} levels beaten`;
}

function showGame() {
  document.body.dataset.screen = 'game';
  $('level').textContent = `Level ${run!.number}`;
  $('message').textContent = run!.level.tip ?? TIP;
  shown = run!.done.slice();
  showMoves();
  showGoals();
  return view.show(run!.board);
}

function play(number: number) {
  run = new Run(number, LEVELS[number - 1]);
  save.run = run.save();
  store(save);
  void showGame();
}

/** A dialog with one main button, and a second one that goes back to the map. */
function ask(html: string, action: string, then: () => void) {
  $('dialog-body').innerHTML = html;
  $('dialog-yes').textContent = action;
  $('dialog-yes').onclick = () => {
    dialog.close();
    then();
  };
  $('dialog-no').hidden = action === 'Back to the map';
  dialog.showModal();
}

function offer(number: number) {
  const level = LEVELS[number - 1];
  const hardest = number === LEVELS.length ? '<p>The hardest level of the chapter.</p>' : '';
  ask(
    `<h2>Level ${number}</h2>${hardest}<ul class="goals">${goalsHtml(level, level.goals.map(() => 0))}</ul>
    <p>${level.goals.map((g) => `${VERBS[g.type]} ${goalText(g, g.count)}`).join('<br>')}</p>${level.layout && level.tip ? `<p>${level.tip}</p>` : ''}<p><b>${level.moves} moves</b></p>`,
    'Play',
    () => play(number),
  );
}

function settled() {
  const { number, status, level } = run!;
  if (status === 'playing') {
    save.run = run!.save();
    store(save);
    return;
  }
  view.lock();
  save.run = null;
  if (status === 'lost') {
    store(save);
    const left = level.goals.flatMap((g, i) => (run!.done[i] < g.count ? [goalText(g, g.count - run!.done[i])] : []));
    ask(`<h2>Out of moves</h2><ul class="goals">${goalsHtml(level, run!.done)}</ul><p>Still needed: ${left.join(', ')}.</p>`, 'Try again', () => play(number));
    return;
  }
  save.stars[number - 1] = Math.max(save.stars[number - 1] ?? 0, run!.stars);
  store(save);
  view.praise('Perfect match!');
  const last = number === LEVELS.length;
  const text = last ? 'That was the last level for now. More are on the way.' : `${run!.movesLeft} ${run!.movesLeft === 1 ? 'move' : 'moves'} to spare.`;
  window.setTimeout(
    () => ask(`<h2>Level ${number} complete</h2>${starsHtml(run!.stars)}<p>${text}</p>`, last ? 'Back to the map' : 'Next level', () => (last ? showMap() : offer(number + 1))),
    900,
  );
}

$('path').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-level]');
  if (!button) return;
  const number = Number(button.dataset.level);
  if (save.run?.level === number) resume();
  else offer(number);
});

function resume() {
  run = new Run(save.run!.level, LEVELS[save.run!.level - 1], Math.random, save.run!);
  void showGame();
}

$('dialog-no').onclick = () => {
  dialog.close();
  showMap();
};
// Escape is the same as going back to the map, so a finished board is never left on screen.
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  dialog.close();
  showMap();
});
$('back').addEventListener('click', async () => {
  await view.whenIdle();
  // The level may have just ended, and then its dialog leads on.
  if (run!.status === 'playing') showMap();
});
$('hint').addEventListener('click', () => view.showHint());

for (const el of document.querySelectorAll<HTMLElement>('[data-piece]')) {
  const [kind, special] = el.dataset.piece!.split(' ');
  el.innerHTML = pieceSvg(Number(kind), special as 'row' | 'firework' | 'ball' | 'wings', 120);
}

async function boot() {
  await Promise.all([
    loadTextures(),
    document.fonts.load('40px Shrikhand').catch(() => []),
    document.fonts.load('800 40px "Outfit Variable"').catch(() => []),
  ]);
  await view.start();
  $('loading').remove();
  if (save.run) resume();
  else showMap();
}

boot().catch((error) => {
  console.error(error);
  $('loading').textContent = 'The game could not start. It needs a browser with WebGL turned on.';
});
