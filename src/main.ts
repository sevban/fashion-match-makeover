import '@fontsource/lobster/latin-400.css';
import '@fontsource-variable/outfit/wght.css';
import './style.css';
import { LOVE_EACH, LOVE_FULL, Run, progress, type SavedRun } from './core/level';
import { lessonFor, looksAt, startLesson, type Lesson } from './core/lessons';
import { LEVELS } from './core/levels';
import { MOST_LIVES, VIDEO_LIVES, addLives, clock, livesAt, loseLife, nextLifeIn } from './core/lives';
import { PRACTICES, practice } from './core/practice';
import { EXTRA_MOVES, CHAPTER, SHOP, VIDEO_GOLD, buy, reward, spend, startWith, type Boost, type ItemId, type PowerUp } from './core/shop';
import { watchVideo } from './ads';
import { layNumbers, type ButtonStyle, type Look } from './city/looks';
import { drawPlaces, mapHtml, layGround } from './city/map';
import { finished, shut } from './closing';
import { close, drawn, hangIn, part } from './curtain';
import { downloadEnding, downloadPhoto, prepare } from './download';
import { HEART, itemSvg } from './itemArt';
import { load, store } from './storage';
import { GIRLS } from './story/girls';
import { chapterOf, endingFor, girlFor, pictureFor, unlockedBy } from './story/story';
import { loadAfter, loadPicture, pictureReady } from './story/ahead';
import { albumHtml, downloadHtml, endingHtml, filmHtml, girlsHtml, meetHtml, sceneHtml, swipeHtml } from './story/album';
import { $, AD_ICON, anyLevelHtml, BACK_ICON, MOST_GOLD, boostsHtml, buyHtml, coachHtml, goalText, goalsHtml, goalsText, goldHtml, helpHtml, howManyHtml, lessonTrayHtml, lifeButtonHtml, livesHtml, meterHtml, rescueHtml, settingsHtml, shopHtml, testTrayHtml, trayHtml } from './ui';
import { loadTextures } from './view/art';
import { BoardView, tallness, type Aim } from './view/boardView';
import { ENDINGS } from './view/finale';

const UNCOVER_MS = 400;
const TIP = 'Swap to match three. Tap special pieces.';
const save = load();
const { wallet } = save;
const dialog = $<HTMLDialogElement>('dialog');
let run: Run | null = null;
/** The level was opened from the testing menu, so it earns nothing and the story stays where it was. */
let trial = false;
/** The lesson that the level opened with, and the step it is at. `loose` gives the board back to chance, and `boosts` wait until it is over. */
let course: { lesson: Lesson; at: number; loose: () => void; boosts: Boost[] } | null = null;
/** The last words of a lesson are under the board, until the next move. */
let closing = false;
/** Goal progress as shown, which follows the animation rather than the rules. */
let shown: number[] = [];
/** The love meter as shown, in the same way. */
let warmth = 0;
/** The power-up waiting for the player to pick a spot, or the special piece in the level for testing. */
let aiming: Aim | null = null;

const view = new BoardView($('board'), {
  onTurn: (turn, tool) => {
    run!.take(turn, tool !== null);
    // Moves in a lesson are free.
    if (course) run!.movesLeft++;
    else if (closing) tell(run!.level.tip ?? TIP);
    closing = false;
    // The save waits for the board to settle, so closing the page half way undoes the move and the cost together.
    if (tool && !run!.level.endless) spend(wallet, tool);
    if (aiming) say(run!.level.tip ?? TIP);
    aiming = null;
    showTray();
    showMoves();
  },
  onStep: (step) => {
    shown = run!.level.goals.map((goal, i) => Math.min(goal.count, shown[i] + progress(goal, step)));
    warmth = Math.min(LOVE_FULL, warmth + step.clears.length * LOVE_EACH);
    showGoals();
  },
  onMessage: say,
  onSettled: settled,
  onPut: () => takeAim(null),
});

view.sounds.muted = save.muted;
view.sounds.spoken = save.voices;
document.body.dataset.look = save.look;
document.body.dataset.buttons = save.buttons;

let messageTimer = 0;
function say(text: string) {
  tell(text);
  clearTimeout(messageTimer);
  if (!aiming) messageTimer = window.setTimeout(() => tell(run?.level.tip ?? TIP), 4000);
}

/** The line under the board has a fixed height, so a long message can't change the size of the board. */
function tell(text: string) {
  $('tip').textContent = text;
  shrink('tip');
}

/** Makes text smaller until it fits the box around it, for phones set to larger text. */
function shrink(id: string) {
  const text = $(id);
  const box = text.parentElement!;
  for (let size = 100; size >= 40; size -= 5) {
    text.style.fontSize = `${size}%`;
    if (box.scrollHeight <= box.clientHeight + 1 && box.scrollWidth <= box.clientWidth) return;
  }
}

const BESIDE = matchMedia('(min-width: 900px) and (min-height: 480px), (min-width: 560px) and (max-height: 479px)');
/**
 * Picks the layout of a level: the compact one if the usual one leaves no room for a board as wide as the screen.
 * It runs only when a level opens or the screen changes, so the board keeps its size while you play.
 */
function arrange() {
  shrink('title');
  if (document.body.dataset.screen !== 'game') return;
  document.body.classList.remove('compact');
  const stage = $('stage');
  const main = stage.parentElement!;
  if (!BESIDE.matches && (stage.clientHeight < stage.clientWidth * tallness(run!.board) || main.scrollHeight > main.clientHeight)) document.body.classList.add('compact');
  shrink('tip');
}
window.addEventListener('resize', arrange);
void document.fonts.ready.then(arrange);

function showMoves() {
  $('moves').innerHTML = run!.unlimited ? '<span aria-label="Unlimited">∞</span>' : String(run!.movesLeft);
  $('moves').parentElement!.classList.toggle('few', !run!.unlimited && run!.movesLeft <= 5);
}

function showTray() {
  if (course) return showLessonTray();
  const { endless } = run!.level;
  $('tray').classList.toggle('testing', !!endless);
  $('tray').innerHTML = endless ? testTrayHtml(aiming) : trayHtml(wallet, aiming as PowerUp | null, run!.unlimited);
}

function showGoals() {
  $('goals').innerHTML = goalsHtml(run!.level, shown);
  const { drain } = run!.level;
  const meter = $('meter');
  meter.hidden = !drain;
  if (!drain) return;
  // Only the width changes from one time to the next, so that it slides there.
  const next = document.createElement('template');
  next.innerHTML = meterHtml(warmth, drain);
  const [bar, was] = [next.content.querySelector('i')!, meter.querySelector('i')];
  if (!was) return meter.replaceChildren(next.content);
  was.className = bar.className;
  was.setAttribute('aria-valuenow', String(warmth));
  was.querySelector('i')!.style.width = bar.querySelector('i')!.style.width;
  meter.querySelector('b')!.textContent = next.content.querySelector('b')!.textContent;
}

/** Goals and meter as the rules have them. */
function catchUp() {
  shown = run!.done.slice();
  warmth = run!.love;
  showGoals();
}

function showGold() {
  $('gold').innerHTML = goldHtml(wallet.gold);
}

/** The lives the player has right now. */
const livesNow = () => livesAt(save.lives, Date.now()).count;

function takeLife() {
  save.lives = loseLife(save.lives, Date.now());
}

/** Draws the pop-up of lives again when one comes back. Null while it isn't open. */
let livesPopUp: { count: number; draw: () => void } | null = null;

/** The heart in the top bar and the pop-up, if it is open. This runs every second, for the countdown. */
function showLives() {
  const now = Date.now();
  if (document.body.dataset.screen === 'map') {
    $('lives').innerHTML = lifeButtonHtml(save.lives, now);
    $('lives').setAttribute('aria-label', `Lives: ${livesNow()} of ${MOST_LIVES}`);
  }
  if (!livesPopUp) return;
  if (livesPopUp.count !== livesNow()) livesPopUp.draw();
  else if (livesNow() < MOST_LIVES) $('wait').textContent = clock(nextLifeIn(save.lives, now));
}
setInterval(showLives, 1000);

/** The lives, and a video for more when there are none. `then` is what the player needs one for. */
function openLives(then?: () => void, no: Button = CLOSE) {
  const yes = $('dialog-yes');
  const close = (next?: () => void) => async () => {
    if (!(await shut(dialog))) return;
    livesPopUp = null;
    next?.();
  };
  const draw = () => {
    const count = livesNow();
    livesPopUp = { count, draw };
    $('dialog-body').innerHTML = livesHtml(save.lives, Date.now());
    $('dialog-no').hidden = !!count && !then;
    yes.innerHTML = count ? (then ? 'Play' : 'Close') : `${AD_ICON}Get ${VIDEO_LIVES} lives`;
    yes.onclick = count ? close(then) : watch;
  };
  const watch = async () => {
    if (!(await watchVideo('lives'))) return;
    save.lives = addLives(save.lives, VIDEO_LIVES, Date.now());
    store(save);
    showLives();
    if (then) await close(then)();
  };
  ask('', '', () => {}, no);
  $('dialog-no').onclick = close(no.then);
  draw();
}

/** Goes on if there is a life to play with, and otherwise says how to get one. */
function withLife(then: () => void, no?: Button) {
  if (livesNow()) then();
  else openLives(then, no);
}

/** The map as it was last drawn. */
let drawnMap = '';

function showMap() {
  const arriving = document.body.dataset.screen !== 'map';
  document.body.dataset.screen = 'map';
  view.sleep();
  showGold();
  showLives();
  // With hundreds of levels, drawing it takes a phone a few frames. Closing a dialog over the map changes nothing on it.
  const map = mapHtml(save.stars);
  if (map !== drawnMap) {
    $('streets').innerHTML = drawnMap = map;
    drawPlaces($('path'));
  }
  $('continue').hidden = !save.run;
  if (save.run) $('continue').textContent = `Continue level ${save.run.level}`;
  // The next place to go, or the last one when every level is beaten.
  if (arriving) ($('path').querySelector('.next b') ?? $('path').querySelector('[data-level="300"] b'))?.scrollIntoView({ block: 'center' });
  $('progress').hidden = save.stars.length < LEVELS.length;
}

const swish = (ms: number) => view.sounds.curtain(ms);
/** The board holds still while the curtains move, which leaves a phone more room to move them smoothly. */
const closeCurtain = (inFront = false) => close(() => {
  view.sleep();
  swish(550);
}, inFront);
const partCurtain = () => part(() => {
  view.sleep();
  swish(650);
});

/** To the map. From a level, that is behind the curtains. */
async function leave() {
  if (document.body.dataset.screen !== 'map') await closeCurtain();
  showMap();
  await partCurtain();
}

/** The level comes out from behind the curtains, unless `reveal` takes something else off it. */
async function showGame(reveal?: () => Promise<unknown>, lesson: typeof course = null) {
  if (!reveal) await closeCurtain();
  document.body.dataset.screen = 'game';
  course = lesson;
  closing = false;
  document.body.classList.toggle('lesson', !!lesson);
  // It stays on after the lesson, so that the board keeps its place.
  document.body.classList.toggle('taught', !!lesson);
  $('coach').hidden = !lesson;
  won.hidden = true;
  if (lesson) showCoach();
  view.wakeUp();
  const { endless } = run!.level;
  $('level').textContent = endless ? 'Test level' : `Level ${run!.number}`;
  $('goals').hidden = !!endless;
  $('test').hidden = !endless;
  tell(run!.level.tip ?? TIP);
  aiming = null;
  showTray();
  showMoves();
  catchUp();
  arrange();
  await view.show(run!.board, async () => {
    await (reveal ?? partCurtain)();
    view.wakeUp();
  });
  if (lesson && course === lesson) showStep();
}

/** What the coach has to say about the step the lesson is at. */
function showCoach() {
  const { lesson, at } = course!;
  $('coach').innerHTML = coachHtml(lesson.name, lesson.steps[at].say);
  shrink('say');
}

function showLessonTray() {
  const { swap, tap } = course!.lesson.steps[course!.at];
  $('tray').classList.remove('testing');
  $('tray').innerHTML = lessonTrayHtml(!swap && tap === undefined);
}

/** Puts the step the lesson is at on the board. */
function showStep() {
  const step = course!.lesson.steps[course!.at];
  const pressed = $('tray').contains(document.activeElement);
  showCoach();
  showTray();
  view.guide({ look: looksAt(step, run!.board), move: step.swap ?? (step.tap === undefined ? [] : [step.tap]) });
  // The button that was pressed is gone, so the keyboard goes on to the next one, or to the board.
  if (pressed) ($('tray').querySelector<HTMLElement>('[data-lesson=next]') ?? $('board')).focus({ preventScroll: true });
}

/** Opens a level at its start, with its lesson if there is one. The boosts are paid for once they are on the board. */
function begin(number: number, lesson: Lesson | null | undefined, boosts: Boost[], reveal?: () => Promise<unknown>) {
  if (lesson) {
    const { run: led, loose } = startLesson(lesson);
    run = led;
    void showGame(reveal, { lesson, at: 0, loose, boosts });
    return;
  }
  run = new Run(number, LEVELS[number - 1]);
  startWith(run, wallet, boosts);
  void showGame(reveal);
}

/** The lesson that comes with a level, unless the player has had it or has beaten the level already. */
const lessonDue = (number: number) => (save.stars[number - 1] || save.taught.includes(number) ? undefined : lessonFor(number));

const FADE_MS = 600;
/** The lesson is over, and the player goes on from the same board. The rest of the page fades in. */
function endLesson() {
  const { lesson, loose, boosts, at } = course!;
  const last = lesson.steps.length - 1;
  const pressed = $('tray').contains(document.activeElement);
  course = null;
  loose();
  view.guide(null);
  startWith(run!, wallet, boosts);
  if (boosts.length) view.freshen();
  if (!trial) save.taught.push(lesson.level);
  document.body.classList.remove('lesson');
  $('coach').hidden = true;
  showTray();
  showMoves();
  catchUp();
  arrange();
  closing = at === last;
  tell(closing ? lesson.steps[last].say : run!.level.tip ?? TIP);
  for (const part of [...$('till').children, $('tray'), $('message')]) part.animate({ opacity: [0, 1] }, { duration: FADE_MS, easing: 'ease-out' });
  if (pressed) $('board').focus({ preventScroll: true });
}

async function skipLesson() {
  const skipped = course;
  await view.whenIdle();
  // The move that was being played may have been the last one.
  if (!skipped || course !== skipped) return;
  endLesson();
  saveRun();
}

/** On to the next step. The last one has nothing to do, so the lesson is over by then. */
function nextStep() {
  course!.at++;
  if (course!.at < course!.lesson.steps.length - 1) showStep();
  else endLesson();
}

function play(number: number, boosts: Boost[], reveal?: () => Promise<unknown>) {
  trial = false;
  loadAfter(number);
  begin(number, lessonDue(number), boosts, reveal);
  save.run = run!.save();
  store(save);
}

const testBoard = $<HTMLSelectElement>('test-board');
testBoard.innerHTML = PRACTICES.map(({ name }, i) => `<option value="${i}">${name}</option>`).join('');

/** The level for testing. It never touches the saved game, so a level left half way is still there to continue. */
async function test(reveal?: () => Promise<unknown>) {
  await view.whenIdle();
  trial = false;
  run = practice(PRACTICES[Number(testBoard.value)]);
  await showGame(reveal);
}

/** Any level, reached or not, without its picture, boosts or curtains. Its lesson comes along each time, so that it can be tested. */
async function tryLevel(number: number, lesson: Lesson | null = lessonFor(number) ?? null) {
  await view.whenIdle();
  trial = true;
  begin(number, lesson, [], async () => {});
}

/** The menu of every level, for testing. It opens at the level that is open, or the one the player has reached. */
async function openLevels() {
  if (!(await shut(dialog, { leadsOn: true }))) return;
  const reached = Math.min(LEVELS.length, save.stars.length + 1);
  ask(anyLevelHtml(document.body.dataset.screen === 'game' ? run!.number || reached : reached), 'Close', CLOSE.then, CLOSE);
  const here = $('dialog-body').querySelector<HTMLElement>('[aria-current]')!;
  here.scrollIntoView({ block: 'center' });
  here.focus({ preventScroll: true });
}

async function pickLevel(number: number) {
  if (await shut(dialog)) await tryLevel(number);
}

/** From the settings, which are open over the map or a level. */
async function openTest() {
  if (await shut(dialog)) await test();
}

interface Button {
  label: string;
  then: () => void;
  /** It opens another dialog. */
  leadsOn?: boolean;
}

/** A dialog with one main button, and a second one that goes back to the map unless told otherwise. `leadsOn` is for the main one. */
function ask(html: string, action: string, then: () => void, no: Button = { label: 'Back to the map', then: leave }, leadsOn = false) {
  $('dialog-body').innerHTML = html;
  $('dialog-yes').textContent = action;
  $('dialog-yes').onclick = async () => {
    if (await shut(dialog, { leadsOn })) then();
  };
  $('dialog-no').hidden = action === no.label;
  $('dialog-no').textContent = no.label;
  $('dialog-no').removeAttribute('aria-label');
  $('dialog-no').onclick = async () => {
    if (await shut(dialog, { leadsOn: no.leadsOn })) no.then();
  };
  dialog.className = '';
  dialog.showModal();
  fitPhoto();
  $('dialog-body').scrollTop = 0;
  $('dialog-yes').focus({ preventScroll: true });
}

const SMALLEST_PHOTO = 96;
/** Makes the photo in a dialog as small as it must be for the words under it to show. Phones set to larger text need this most. */
function fitPhoto() {
  const body = $('dialog-body');
  const image = body.querySelector<HTMLElement>('.photo img');
  dialog.classList.remove('tight');
  if (!image || !dialog.open) return;
  const fit = () => {
    image.style.maxHeight = '';
    const over = body.scrollHeight - body.clientHeight;
    const height = image.offsetHeight;
    if (over > 0) image.style.maxHeight = `${Math.max(SMALLEST_PHOTO, height - over)}px`;
    return over / height;
  };
  // A photo that would lose a lot gets some room back from the title and the spaces.
  if (fit() > 0.15) {
    dialog.classList.add('tight');
    fit();
  }
}
// The size changes when the picture has loaded, and when the phone is turned.
new ResizeObserver(fitPhoto).observe($('dialog-body'));

/** Turns the open dialog into a story screen: a picture that fills the top, and the rest below or beside it. */
function fillScreen() {
  dialog.className = 'full story';
  fitStory();
}

/** Makes the words of a story screen smaller until they fit, for phones set to larger text. The picture has already given way by then. */
function fitStory() {
  if (!dialog.classList.contains('story')) return;
  const fits = (e: Element) => e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1;
  for (const part of dialog.querySelectorAll<HTMLElement>('.scene p, .sheet')) {
    // The caption that stands in for a picture is cut off by the box around it.
    const box = part.matches('p') ? part.parentElement! : part;
    for (let size = 100; size >= 50; size -= 5) {
      part.style.zoom = `${size}%`;
      if (fits(box)) break;
    }
  }
}
window.addEventListener('resize', fitStory);

/** On to a level, from the map or from the one that just ended. The curtains close on that and open on the level's picture. */
async function offerNext(number: number) {
  void loadPicture(number);
  await closeCurtain(true);
  await pictureReady(number);
  offer(number);
  dialog.classList.add('curtained');
  hangIn(dialog);
  await partCurtain();
}

/** The same level once more, without its picture. The curtains stay shut behind the offer, and open on the new board. */
async function offerAgain(number: number) {
  await closeCurtain();
  offer(number, false);
}

/** What a level asks for, and the boosts to start it with. It opens on the story's picture, or as a small pop-up without it. */
function offer(number: number, story = true) {
  const picked: Boost[] = [];
  const level = LEVELS[number - 1];
  const task = `<div class="task"><h2>Level ${number}<small>${level.moves} moves</small></h2><div class="goal"><ul class="goals">${goalsHtml(level, level.goals.map(() => 0))}</ul><p>${goalsText(level)}</p></div></div>`;
  const hardest = number % CHAPTER === 0 ? '<p><b>The hardest level of the chapter.</b></p>' : '';
  const tip = (level.layout || level.portals || level.belts || level.drain) && level.tip ? `<p>${level.tip}</p>` : '';
  const rest = `${hardest || tip ? `<div class="tip">${hardest}${tip}</div>` : ''}<div id="boosts"></div>`;
  const start = () => play(number, picked.slice());
  if (story) {
    ask(sceneHtml(number, task + rest), 'Play', start);
    fillScreen();
    $('dialog-no').innerHTML = BACK_ICON;
    $('dialog-no').setAttribute('aria-label', 'Back to the map');
    // What comes next is put behind the picture, which then fades from it.
    let leaving = false;
    const fadeTo = (next: (fade: () => Promise<unknown>) => void) => () => {
      if (leaving) return;
      leaving = true;
      next(async () => {
        await drawn();
        view.sleep();
        await shut(dialog);
      });
    };
    $('dialog-yes').onclick = fadeTo((fade) => play(number, picked.slice(), fade));
    $('dialog-no').onclick = fadeTo((fade) => {
      showMap();
      void fade();
    });
  } else {
    ask(`<div class="parts">${task}${rest}</div>`, 'Play', start);
    dialog.className = 'offer';
  }
  const show = () => {
    $('boosts').innerHTML = boostsHtml(wallet, picked);
  };
  show();
  fitStory();
  $('boosts').onclick = async (e) => {
    const id = clicked(e, 'boost') as Boost | undefined;
    if (!id) return;
    if (picked.includes(id)) picked.splice(picked.indexOf(id), 1);
    // One bought here is for this level.
    else if (wallet.items[id] || (await offerToBuy(id))) picked.push(id);
    show();
    $('boosts').querySelector<HTMLElement>(`[data-boost=${id}]`)!.focus();
  };
}

const till = $<HTMLDialogElement>('buy');
till.addEventListener('cancel', (e) => {
  e.preventDefault();
  $('buy-no').click();
});

/**
 * A pop-up over the open dialog that sells an item, as many as the gold is enough for. Without enough for one,
 * it pays for watching a video, once for each level played. True if the player bought any.
 */
function offerToBuy(id: ItemId): Promise<boolean> {
  const { price } = SHOP[id];
  const [yes, no] = [$('buy-yes'), $('buy-no')];
  return new Promise((done) => {
    const close = async (count: number) => {
      if (!(await shut(till))) return;
      for (let i = 0; i < count; i++) buy(wallet, id);
      if (count) store(save);
      // The map is behind the dialog.
      showGold();
      done(count > 0);
    };
    const show = () => {
      const most = Math.floor(wallet.gold / price);
      $('buy-body').innerHTML = buyHtml(wallet, id, save.paid ? undefined : 'Watch a video to get more.') + (most ? '<div id="how-many"></div>' : '');
      no.hidden = !most && save.paid;
      if (most) pick(1, most);
      else if (save.paid) {
        yes.textContent = 'OK';
        yes.onclick = () => void close(0);
      } else {
        yes.innerHTML = `${AD_ICON}Get ${VIDEO_GOLD} gold`;
        yes.onclick = watch;
      }
      yes.focus({ preventScroll: true });
    };
    const pick = (count: number, most: number) => {
      $('how-many').innerHTML = howManyHtml(count, most);
      yes.textContent = `Buy ${count} for ${count * price} gold`;
      yes.onclick = () => void close(count);
      $('how-many').onclick = (e) => {
        const wanted = clicked(e, 'count');
        if (!wanted) return;
        const pressed = (e.target as HTMLElement).ariaLabel;
        pick(Number(wanted), most);
        // The button that was pressed has been drawn anew.
        const again = $('how-many').querySelector<HTMLElement>(`[aria-label="${pressed}"]:enabled`);
        (again ?? yes).focus({ preventScroll: true });
      };
    };
    const watch = async () => {
      if (!(await watchVideo('gold')) || save.paid) return;
      wallet.gold += VIDEO_GOLD;
      save.paid = true;
      store(save);
      show();
    };
    no.onclick = () => void close(0);
    show();
    till.showModal();
    yes.focus({ preventScroll: true });
  });
}

/** The value of data-`name` on the button that was clicked. */
const clicked = (e: Event, name: string) => (e.target as HTMLElement).closest<HTMLElement>(`button[data-${name}]`)?.dataset[name];

function openShop() {
  ask(shopHtml(wallet), 'Done', showGold, { label: 'Done', then: showGold });
}

/** Offers an item of the shop in the pop-up, so that a stray tap never spends gold. */
async function sell(id: ItemId) {
  await offerToBuy(id);
  // Even without buying, a video may have added gold.
  const at = $('dialog-body').scrollTop;
  $('dialog-body').innerHTML = shopHtml(wallet);
  $('dialog-body').scrollTop = at;
  $('dialog-body').querySelector<HTMLElement>(`[data-buy=${id}]`)!.focus({ preventScroll: true });
}

/** How many levels' photos the albums show: the ones beaten, or all of them while testing. */
const photosOpen = () => (save.allAlbums ? LEVELS.length : save.stars.length);

const albums = $<HTMLDialogElement>('albums');
/** The chapter of the girl whose album is open, or 0 for the list of girls. */
let album = 0;
/** Where the list of girls was scrolled to, so that Back returns there. */
let listTop = 0;

/** The girls as albums, or the photos of one of them. */
function showAlbum(chapter: number) {
  const body = $('album');
  if (!album) listTop = body.scrollTop;
  const from = album;
  album = chapter;
  const open = photosOpen();
  $('albums-title').textContent = chapter ? GIRLS[chapter - 1].name : 'Album';
  $('albums-back').setAttribute('aria-label', chapter ? 'Back to all girls' : 'Back to the map');
  body.innerHTML = chapter ? albumHtml(chapter, open) : girlsHtml(open);
  body.scrollTop = chapter ? 0 : listTop;
  const focus = !chapter && from ? body.querySelector<HTMLElement>(`[data-girl="${from}"]`) : $('albums-back');
  focus?.focus({ preventScroll: true });
}

function openPhotos() {
  album = listTop = 0;
  $('album').scrollTop = 0;
  albums.showModal();
  showAlbum(0);
}

/** From a girl's album to the list of girls, and from there to the map. */
function leaveAlbum() {
  if (album) showAlbum(0);
  else albums.close();
}

$('won-double').insertAdjacentHTML('afterbegin', AD_ICON);
$('albums-back').innerHTML = BACK_ICON;
$('albums-back').addEventListener('click', leaveAlbum);
albums.addEventListener('cancel', (e) => {
  e.preventDefault();
  leaveAlbum();
});
$('album').addEventListener('click', (e) => {
  const girl = Number(clicked(e, 'girl'));
  const level = Number(clicked(e, 'photo'));
  if (girl) showAlbum(girl);
  else if (level) openPhoto(level);
  else if ((e.target as HTMLElement).closest('[data-ending]')) openEnding(album);
});

const viewer = $<HTMLDialogElement>('viewer');
const closeViewer = () => void shut(viewer, { moving: $('photo') });
viewer.addEventListener('cancel', (e) => {
  e.preventDefault();
  closeViewer();
});

/** What a download button in the viewer does. `unlocked` lists what the player has already watched a video for, and grows. */
function downloader(thing: 'photo' | 'video', unlocked: number[], download: (wanted: number) => Promise<string>) {
  const note = $('note');
  let saving = false;
  void prepare();
  const get = async (wanted: number, button: HTMLElement) => {
    if (saving) return;
    saving = true;
    note.textContent = '';
    if (!unlocked.includes(wanted) && (await watchVideo(thing))) {
      unlocked.push(wanted);
      store(save);
      button.innerHTML = downloadHtml(true);
      button.removeAttribute('aria-label');
    }
    if (unlocked.includes(wanted)) {
      note.textContent = 'Saving…';
      const result = await download(wanted);
      // The player may have closed the pop-up while it was saving.
      if (!button.isConnected) return;
      note.textContent = result;
    }
    saving = false;
  };
  return { get, busy: () => saving };
}

/** One picture in a pop-up over the album. Scrolling up or down brings the pop-up of the same girl's photo before or after it. */
function openPhoto(level: number) {
  let at = level;
  const chapter = chapterOf(level);
  const first = (chapter - 1) * CHAPTER + 1;
  const saver = downloader('photo', save.downloads, (wanted) => downloadPhoto(pictureFor(wanted)!, `${girlFor(wanted)!.name.toLowerCase()}-${wanted}`));
  $('photo').innerHTML = swipeHtml(chapter, photosOpen(), save.downloads);
  const swipe = $('swipe');
  const slides = [...swipe.children] as HTMLElement[];
  const note = $('note');
  note.textContent = '';
  const go = (to: number, behavior: ScrollBehavior) => slides[to - first].scrollIntoView({ block: 'start', behavior });
  swipe.onscroll = () => {
    const now = Math.round(swipe.scrollTop / swipe.clientHeight) + first;
    if (!slides[now - first] || now === at) return;
    at = now;
    viewer.className = '';
    if (!saver.busy()) note.textContent = '';
  };
  swipe.onclick = (e) => {
    const action = clicked(e, 'do');
    const card = (e.target as HTMLElement).closest('article');
    if (action === 'next') go(at + 1, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
    // Outside the pop-up is the album, so a tap there goes back to it.
    else if (!card || action === 'close') closeViewer();
    else if (action === 'download') void saver.get(at, card.querySelector('[data-do=download]')!);
  };
  viewer.onclose = () => {
    $('photo').innerHTML = '';
    document.querySelector(`#album [data-photo="${at}"]`)?.scrollIntoView({ block: 'nearest' });
  };
  // Until the first scroll, the pop-up moves up a little once to show that there is more below.
  viewer.className = slides[level - first + 1] ? 'fresh' : '';
  viewer.showModal();
  go(level, 'instant');
  // Turning the phone changes the height of every picture.
  new ResizeObserver(() => go(at, 'instant')).observe(swipe);
  // The arrow keys move between pictures too.
  swipe.focus({ preventScroll: true });
}

/** The end of a girl's story in a pop-up over her album. A tap outside it goes back. */
function openEnding(chapter: number) {
  const saver = downloader('video', save.endings, () => {
    const { url, video } = endingFor(chapter * CHAPTER)!;
    return downloadEnding(url, `${GIRLS[chapter - 1].name.toLowerCase()}-ending`, video ? 'mp4' : 'webp');
  });
  $('photo').innerHTML = filmHtml(chapter, save.endings.includes(chapter));
  $('note').textContent = '';
  $('swipe').onclick = (e) => {
    const action = clicked(e, 'do');
    if (action === 'download') void saver.get(chapter, $('swipe').querySelector('[data-do=download]')!);
    else if (action === 'close' || !(e.target as HTMLElement).closest('article')) closeViewer();
  };
  viewer.onclose = () => void ($('photo').innerHTML = '');
  viewer.className = '';
  viewer.showModal();
}

const CLOSE = { label: 'Close', then: () => {} };

/** Whether the level that is open can be left, or covered by the settings. One that is just ending has to finish first. */
const canLeave = () => !dialog.open && (run!.status === 'playing' || !won.hidden);

/** Opened by the gear. */
async function openSettings() {
  await view.whenIdle();
  if (dialog.open || (document.body.dataset.screen === 'game' && !canLeave())) return;
  ask(settingsHtml(save), 'Help', openHelp, CLOSE, true);
}

function toggleSound() {
  save.muted = view.sounds.muted = !save.muted;
  store(save);
  // A chime shows that the sound is back.
  view.sounds.create();
  redrawSettings('sound');
}

function toggleVoices() {
  save.voices = view.sounds.spoken = !save.voices;
  store(save);
  // One message shows that the voice is back.
  view.sounds.say('Sweet!');
  redrawSettings('voices');
}

/** Shows the settings as they are now, with the keyboard still on the one that changed. */
function redrawSettings(changed: string) {
  const at = $('dialog-body').scrollTop;
  $('dialog-body').innerHTML = settingsHtml(save);
  $('dialog-body').scrollTop = at;
  $(changed).focus({ preventScroll: true });
}

function setLook(look: Look) {
  document.body.dataset.look = save.look = look;
  store(save);
  redrawSettings(`look-${look}`);
}

function setButtons(style: ButtonStyle) {
  document.body.dataset.buttons = save.buttons = style;
  store(save);
  redrawSettings(`style-${style}`);
}

function toggleAlbums() {
  save.allAlbums = !save.allAlbums;
  store(save);
  redrawSettings('all-albums');
}

/** Gives the player the amount of gold typed in the settings. */
function setGold() {
  const amount = $<HTMLInputElement>('gold-amount').valueAsNumber;
  if (Number.isNaN(amount)) return $('gold-amount').focus();
  wallet.gold = Math.min(MOST_GOLD, Math.max(0, Math.trunc(amount)));
  store(save);
  showGold();
  redrawSettings('set-gold');
}

/** For testing: shows what a player without lives sees. */
async function useUpLives() {
  if (!(await shut(dialog, { leadsOn: true }))) return;
  save.lives = { count: 0, since: Date.now() };
  store(save);
  showLives();
  openLives();
}

function openHelp() {
  ask(helpHtml(), 'Close', CLOSE.then, CLOSE);
}

function saveRun() {
  if (run!.level.endless) return;
  // Power-ups used in a trial are gone all the same.
  if (!trial) save.run = run!.save();
  store(save);
}

/** Use up a power-up that changes the move limit. */
function giveMoves(id: 'moves' | 'unlimited') {
  if (!wallet.items[id] && !buy(wallet, id)) return;
  spend(wallet, id);
  if (id === 'moves') run!.addMoves(EXTRA_MOVES);
  else run!.unlimited = true;
  view.showCounts();
  catchUp();
  saveRun();
  view.unlock();
  showMoves();
  showTray();
  say(id === 'moves' ? `${EXTRA_MOVES} more moves. Go for it!` : run!.board.grid.some((p) => p!.clock !== undefined) ? 'No move limit now, and the clocks have stopped.' : run!.level.drain ? 'No move limit now, and the meter has stopped draining.' : 'No move limit now. Take your time.');
}

function takeAim(id: Aim | null) {
  aiming = id;
  view.aim(id);
  showTray();
  say(id === 'kiss' ? 'Tap what you want to clear.' : id === 'switch' ? 'Swap any two neighbours.' : id ? 'Tap the item to turn into it.' : run!.level.tip ?? TIP);
}

/** Hammer and Switch wait for a spot on the board. The rest work at once, so they ask first. */
async function choosePower(id: PowerUp) {
  await view.whenIdle();
  if (run!.status !== 'playing' || dialog.open || document.body.dataset.screen !== 'game') return;
  const same = aiming === id;
  if (aiming) takeAim(null);
  if (same) return;
  const use = () => (id === 'kiss' || id === 'switch' ? takeAim(id) : id === 'mixtape' ? void view.shuffle() : giveMoves(id));
  const owned = wallet.items[id] > 0;
  if (owned && (id === 'kiss' || id === 'switch')) return use();
  const { name, about, price } = SHOP[id];
  const html = `<i class="big">${itemSvg(id)}</i><h2>${name}</h2><p>${about}</p>`;
  const stay = { label: 'Not now', then: () => {} };
  if (owned) ask(`${html}<p>You have ${wallet.items[id]}.</p>`, 'Use it', use, stay);
  else if (wallet.gold < price) ask(buyHtml(wallet, id), 'Keep playing', stay.then, { ...stay, label: 'Keep playing' });
  else {
    ask(buyHtml(wallet, id), `Buy for ${price} gold`, () => {
      buy(wallet, id);
      store(save);
      showTray();
      use();
    }, stay);
  }
}

/** The tray of the level for testing. Everything in it is free. */
async function chooseTool(id: Aim | 'mixtape') {
  await view.whenIdle();
  if (dialog.open || document.body.dataset.screen !== 'game') return;
  const same = aiming === id;
  takeAim(id === 'mixtape' || same ? null : id);
  if (id === 'mixtape') void view.shuffle();
}

async function settled() {
  if (course) {
    nextStep();
    if (course) return run!.level.drain ? catchUp() : undefined;
  }
  const { number, status, level } = run!;
  // The meter drains once everything has settled.
  if (level.drain) catchUp();
  if (status === 'playing') {
    saveRun();
    return;
  }
  view.lock();
  if (!trial) {
    save.run = null;
    save.paid = false;
  }
  if (status === 'lost') {
    // It is taken at once, so closing the page doesn't save it. Extra moves bring it back.
    const before = save.lives;
    if (!trial) takeLife();
    store(save);
    const left = level.goals.flatMap((g, i) => (run!.done[i] < g.count ? [goalText(g, g.count - run!.done[i])] : []));
    const rang = run!.board.rang && run!.movesLeft > 0;
    const cold = !rang && run!.heartbroken && run!.movesLeft > 0;
    await view.finale({ lines: rang ? ENDINGS.alarm : cold ? ENDINGS.love : ENDINGS.moves, stars: null });
    ask(`<h2>${rang ? 'An alarm rang' : cold ? 'Out of love' : 'Out of moves'}</h2>${trial ? '' : `<p class="lost">${HEART}<span>You lost a life. <b>${livesNow()} left.</b> Keep going to get it back.</span></p>`}<ul class="goals">${goalsHtml(level, run!.done)}</ul><p>Still needed: ${left.join(', ')}.${run!.board.rang ? ' Extra moves set the clocks back too.' : ''}${run!.heartbroken ? ' Extra moves fill the love meter half way too.' : ''}</p><div id="rescue">${rescueHtml(wallet)}</div>`, 'Try again', () => void (trial ? tryLevel(number, null) : withLife(() => void offerAgain(number), { label: 'Back to the map', then: leave })), undefined, !trial && !livesNow());
    $('rescue').onclick = async (e) => {
      const id = clicked(e, 'rescue') as 'moves' | 'unlimited' | undefined;
      if (!id || !(await shut(dialog))) return;
      if (!trial) save.lives = before;
      giveMoves(id);
    };
    return;
  }
  const lines = number % CHAPTER === 0 ? ENDINGS.chapter : ENDINGS.level;
  const { stars } = run!;
  const last = number === LEVELS.length;
  if (trial) {
    store(save);
    await view.finale({ lines, stars });
    return showWon(last ? 'Play again' : 'Next level', () => void tryLevel(last ? number : number + 1), stars);
  }
  const gold = reward(stars, save.stars[number - 1] ?? 0);
  wallet.gold += gold;
  save.stars[number - 1] = Math.max(save.stars[number - 1] ?? 0, stars);
  store(save);
  await view.finale({ lines, stars, gold });
  const onward = () => void (last ? leave() : offerNext(number + 1));
  const next = unlockedBy(number);
  if (!next) return showWon(last ? 'Back to the map' : 'Next level', onward, stars, gold);
  // The only way on from the end of a chapter is to meet the next girl.
  const meet = () => ask(meetHtml(next, number + 1, last), last ? 'Back to the map' : `Meet ${next.name}`, onward);
  const who: Button = { label: 'Who’s next?', then: meet, leadsOn: true };
  const ending = endingHtml(number);
  if (!ending) return showWon(who.label, who.then, stars, gold);
  showWon('Continue', () => {
    ask(ending, who.label, who.then, who, true);
    fillScreen();
  }, stars, gold);
}

const won = $('won');
/** The way on from a level that was won, in place of the power-ups. A video doubles the gold, once. */
function showWon(action: string, then: () => void, stars: number, gold = 0) {
  const [next, double] = [$('won-next'), $('won-double')];
  next.textContent = action;
  next.onclick = then;
  double.hidden = !gold;
  double.onclick = async () => {
    if (!(await watchVideo('gold')) || double.hidden) return;
    double.hidden = true;
    wallet.gold += gold;
    store(save);
    view.pay(gold * 2);
    $('won-says').textContent = `You earned ${gold * 2} gold.`;
    next.focus({ preventScroll: true });
  };
  won.hidden = false;
  $('won-says').textContent = `Level complete. ${stars} of 3 stars.${gold ? ` You earned ${gold} gold.` : ''}`;
  next.focus({ preventScroll: true });
}

$('path').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLElement>('[data-level]');
  if (!button) return;
  const number = Number(button.dataset.level);
  if (save.run?.level === number) resume();
  else if (save.run && begun(save.run)) askToGiveUp(save.run.level, number);
  else withLife(() => void offerNext(number));
});

/** Whether a move was made in a level that was left half way. */
const begun = ({ level, movesLeft, extra = 0, unlimited }: SavedRun) => !!unlimited || movesLeft !== LEVELS[level - 1].moves + extra;

/** Only one level can be half way, so playing another one gives it up. That costs a life, as losing it would. */
function askToGiveUp(old: number, next: number) {
  ask(`<h2>Give up level ${old}?</h2><p>You are half way through it. Playing level ${next} instead costs a life.</p><p class="lost">${HEART}<span>You have <b>${livesNow()}</b>.</span></p>`, 'Give up', () => {
    takeLife();
    save.run = null;
    store(save);
    showMap();
    withLife(() => void offerNext(next));
  }, { label: 'Not now', then: () => {} });
}

function resume() {
  trial = false;
  const { level } = save.run!;
  loadAfter(level);
  const lesson = save.run!.movesLeft === LEVELS[level - 1].moves && lessonDue(level);
  // The game was closed during the lesson, so it starts again.
  if (lesson) return begin(level, lesson, []);
  run = new Run(level, LEVELS[level - 1], Math.random, save.run!);
  void showGame();
}

// Escape is the same as the second button, so a finished board is never left on screen.
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  $('dialog-no').click();
});
$('home').addEventListener('click', async () => {
  await view.whenIdle();
  if (canLeave()) void leave();
});
$('continue').addEventListener('click', resume);
$('tray').addEventListener('click', (e) => {
  const step = clicked(e, 'lesson');
  if (step === 'next' && course) return nextStep();
  if (step) return void skipLesson();
  const id = clicked(e, 'power') as PowerUp | undefined;
  if (id) return void choosePower(id);
  const tool = clicked(e, 'tool') as Aim | 'mixtape' | undefined;
  if (tool) void chooseTool(tool);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && aiming && !dialog.open) takeAim(null);
});
// Another board drops in at once, without the curtains.
const again = () => void test(async () => {});
testBoard.addEventListener('change', again);
$('test-new').addEventListener('click', again);
$('lives').addEventListener('click', () => openLives());
$('shop').addEventListener('click', openShop);
$('photos').addEventListener('click', openPhotos);
$('gear').addEventListener('click', () => void openSettings());
$('dialog-body').addEventListener('click', (e) => {
  const setting = (e.target as HTMLElement).closest('#sound, #voices, #all-albums, #set-gold, #no-lives, #test-level, #any-level')?.id;
  if (setting === 'any-level') return void openLevels();
  const any = clicked(e, 'any');
  if (any) return void pickLevel(Number(any));
  if (setting === 'no-lives') return void useUpLives();
  if (setting === 'test-level') return void openTest();
  if (setting) return setting === 'sound' ? toggleSound() : setting === 'voices' ? toggleVoices() : setting === 'all-albums' ? toggleAlbums() : setGold();
  const look = clicked(e, 'look') as Look | undefined;
  if (look) return setLook(look);
  const style = clicked(e, 'style') as ButtonStyle | undefined;
  if (style) return setButtons(style);
  const id = clicked(e, 'buy') as ItemId | undefined;
  if (id) void sell(id);
});
// Not a form, because a page inside another one may not be allowed to submit forms.
$('dialog-body').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.target as HTMLElement).id === 'gold-amount') setGold();
});

// A picture that can't load, such as without a connection, leaves its place empty.
document.addEventListener('error', (e) => {
  if (e.target instanceof HTMLImageElement) e.target.style.visibility = 'hidden';
}, { capture: true });

async function boot() {
  layGround($('streets'));
  layNumbers();
  await Promise.all([
    loadTextures(),
    document.fonts.load('40px Lobster').catch(() => []),
    document.fonts.load('800 40px "Outfit Variable"').catch(() => []),
  ]);
  await view.start();
  // Never straight into a level: browsers keep the game silent until the first tap, so its pieces would drop without a sound.
  showMap();
  arrange();
  await uncover();
  void loadPicture(save.stars.length + 1);
}

/** Fades the loading screen away, once the map behind it is drawn. */
async function uncover() {
  const loading = $('loading');
  await drawn();
  // Taps go through to the map already.
  loading.style.pointerEvents = 'none';
  await finished(loading.animate({ opacity: 0 }, { duration: UNCOVER_MS, easing: 'ease-in-out', fill: 'forwards' }), UNCOVER_MS);
  loading.remove();
}

boot().catch((error) => {
  console.error(error);
  const loading = document.getElementById('loading');
  if (!loading) return;
  loading.classList.add('failed');
  loading.querySelector('p')!.textContent = 'The game could not start. It needs a browser with WebGL turned on.';
});

// An iPhone can still pinch to zoom in spite of touch-action, so the gesture is stopped as it starts. Larger system text is not affected.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('touchstart', (e) => e.touches.length > 1 && e.cancelable && e.preventDefault(), { passive: false });
