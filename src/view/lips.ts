/**
 * The three pictures of the big kiss, in flat reds with glossy patches: puckered lips, relaxed lips and the mark
 * they leave. Each is drawn on a 300x220 sheet with the mouth in the middle.
 */
const EDGE = '#7a0410';
const DEEP = '#a80712';
const RED = '#c4182a';
const GLOSS = '#f65a5c';
const MOUTH = '#4d0726';

/** Several times the size it is drawn at, to stay sharp when it covers the board. */
export const LIPS_PX = 1350;
const sheet = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${LIPS_PX}" height="${(LIPS_PX * 220) / 300}" viewBox="0 0 300 220">${body}</svg>`;

export const PUCKERED = sheet(`
  <path fill="${EDGE}" d="M64 114C74 84 98 28 126 23c12-2 18 8 24 9 6-1 12-11 24-9 28 5 52 61 62 91 0 40-36 80-86 80S64 154 64 114z"/>
  <path fill="${DEEP}" d="M80 105c9-24 26-62 48-69 10-3 16 8 22 8s12-11 22-8c22 7 39 45 48 69-10 7-18-3-26 1-7-10-15 2-22-5-6-10-12-2-15-15-2-8-12-8-14 0-3 13-9 5-15 15-7 7-15-5-22 5-8-4-16 6-26-1z"/>
  <path fill="${RED}" d="M96 90c6-18 18-40 33-45 9-2 14 8 21 8s12-10 21-8c15 5 27 27 33 45-7 5-12-4-19-1-6-9-12 1-17-6-5-8-10-4-18-4s-13-4-18 4c-5 7-11-3-17 6-7-3-12 6-19 1z"/>
  <path fill="${DEEP}" d="M80 126c12-6 20 4 28-1 8 8 14-2 21 4 6 8 12-3 21-3s15 11 21 3c7-6 13 4 21-4 8 5 16-5 28 1-5 32-37 60-70 60s-65-28-70-60z"/>
  <path fill="${RED}" d="M99 138c8-5 13 4 20 0 6 7 12-1 18 4 5 5 8-3 13-3s8 8 13 3c6-5 12 3 18-4 7 4 12-5 20 0-3 21-27 37-51 37s-48-16-51-37z"/>
  <g fill="${GLOSS}">
    <path d="M113 60c5-8 13-9 13-1 0 9-3 22-9 22-7 0-9-13-4-21zM141 62c4-3 14-3 18 0 2 9-1 19-5 21-3 2-6 1-8-1-4-4-7-11-5-20zM187 60c-5-8-12-8-12-1 0 8 3 17 8 18 6 0 8-10 4-17z"/>
    <path d="M112 145c4-3 12-2 15 1 2 7 0 17-6 18-6-1-11-12-9-19zM140 148c5-3 15-3 20 0 1 8 0 18-3 21-2 3-5-3-7-3s-5 6-7 3c-3-4-4-13-3-21zM174 146c4-3 10-4 14-1 2 6-3 16-8 18-6 0-7-11-6-17z"/>
  </g>
  <path fill="${EDGE}" d="M136 106c-8-5-18-9-27-20 5 13 13 20 24 25zM143 101c-5-9-10-18-11-31-3 14 0 25 6 35zM147 99c-1-12 0-24 3-36 3 12 4 24 3 36zM157 101c5-9 10-18 11-31 3 14 0 25-6 35zM164 106c8-5 18-9 27-20-5 13-13 20-24 25zM136 118c-8 3-16 8-23 18 3-11 9-19 20-23zM143 121c-4 7-8 14-9 24-3-11-1-20 5-27zM147 122c-1 9 0 18 3 27 3-9 4-18 3-27zM157 121c4 7 8 14 9 24 3-11 1-20-5-27zM164 118c8 3 16 8 23 18-3-11-9-19-20-23z"/>
  <path fill="${MOUTH}" d="M54 104c-7-3-11 6-4 9 16 5 32 0 47 0 14 0 24 5 36 6 5 5 11 7 17 7s12-2 17-7c12-1 22-6 36-6 15 0 31 5 47 0 7-3 3-12-4-9-15 4-29 0-44 1-14 0-24 5-35 5-3-7-10-11-17-11s-14 4-17 11c-11 0-21-5-35-5-15-1-29 3-44-1z"/>`);

export const RELAXED = sheet(`
  <path fill="${EDGE}" d="M34 102c34-14 58-56 88-61 14-2 21 8 28 9 7-1 14-11 28-9 30 5 54 47 88 61-16 50-66 88-116 88S50 152 34 102z"/>
  <path fill="${DEEP}" d="M56 101c26-15 44-44 68-49 12-2 19 9 26 9s14-11 26-9c24 5 42 34 68 49-9 5-22 4-32 0-20-13-42-17-62-17s-42 4-62 17c-10 4-23 5-32 0z"/>
  <path fill="${RED}" d="M84 87c13-12 25-25 41-27 11-1 18 9 25 9s14-10 25-9c16 2 28 15 41 27-7 5-12 2-18 0-15-8-32-10-48-10s-33 2-48 10c-6 2-11 5-18 0z"/>
  <path fill="${DEEP}" d="M55 116c10-2 20 0 30 6 18 15 42 20 65 20s47-5 65-20c10-6 20-8 30-6-17 37-55 63-95 63s-78-26-95-63z"/>
  <path fill="${RED}" d="M82 133c8-1 13 5 21 8 14 6 30 9 47 9s33-3 47-9c8-3 13-9 21-8-13 23-39 37-68 37s-55-14-68-37z"/>
  <g fill="${GLOSS}">
    <path d="M100 81c4-9 13-16 22-17 6 1 5 8 0 9-6 1-9 3-12 8-4 5-11 5-10 0zM141 74c6 3 12 3 18 0 3 0 3 4-1 6-5 3-11 3-16 0-4-2-4-6-1-6zM176 68c7 1 13 5 17 10 1 4-3 5-7 3-4-3-8-4-11-6-3-3-3-7 1-7z"/>
    <path d="M104 149c4-3 9 1 16 3 6 2 14 2 20 3 5 2 4 9-1 10-5 0-6-4-11-3-4 1-7 1-13-2-7-3-14-8-11-11zM161 157c7-1 15-3 21-6 5-1 6 4 2 7-6 5-14 7-21 7-6-1-7-7-2-8z"/>
  </g>
  <path fill="${MOUTH}" d="M82 104c20-11 44-15 68-15s48 4 68 15c-16 24-42 32-68 32s-52-8-68-32z"/>
  <path fill="#fff" d="M91 103c18-8 38-11 59-11s41 3 59 11c-1 6-7 11-13 10-3 6-14 8-20 5-6 6-20 6-26 1-6 5-20 5-26-1-6 3-17 1-20-5-6 1-12-4-13-10z"/>
  <path fill="#dcd6de" d="M91 103c18-8 38-11 59-11s41 3 59 11c-18-4-38-5-59-5s-41 1-59 5z"/>
  <path fill="none" stroke="#dcd6de" stroke-width="1.6" stroke-linecap="round" d="M150 101v15M125 102l-1 12M175 102l1 12M105 104l-1 6M195 104l1 6"/>
  <path fill="${MOUTH}" d="M33 94c-6-6-14 1-9 7 18 9 40 13 62 8 3-2 2-6-1-7-20 3-38 1-52-8zM267 94c6-6 14 1 9 7-18 9-40 13-62 8-3-2-2-6 1-7 20 3 38 1 52-8z"/>`);

/** Lines fanning out from the mouth, where the lipstick didn't touch. */
const creases = Array.from({ length: 21 }, (_, i) => {
  const x = 50 + i * 10;
  const lean = (x - 150) * 0.2;
  // Uneven lengths and widths, so it looks pressed rather than printed.
  const [long, width] = [[20, 2.2], [34, 3], [25, 1.8], [38, 2.6], [22, 3.2]][i % 5];
  return `<path stroke-width="${width}" d="M${x} 99q${lean * 0.2} ${-long * 0.5} ${lean * 0.6} ${-long}M${x} 113q${lean * 0.2} ${long * 0.6} ${lean * 0.8} ${long * 1.25}"/>`;
}).join('');
const PRINT = `<path d="M30 102c32-12 58-60 90-64 16-2 23 11 30 12 7-1 14-14 30-12 32 4 58 52 90 64-36 3-70-6-94-5-11 0-18 4-26 5-8-1-15-5-26-5-24-1-58 8-94 5z"/>
  <path d="M40 111c34 2 62-6 86-5 10 0 17 5 24 6 7-1 14-6 24-6 24-1 52 7 86 5-18 44-62 76-110 76S58 155 40 111z"/>`;

export const LIPSTICK = sheet(`
  <mask id="creases" maskUnits="userSpaceOnUse" x="0" y="0" width="300" height="220"><rect width="300" height="220" fill="#fff"/><g stroke="#000" stroke-linecap="round" fill="none">${creases}</g></mask>
  <g fill="#ffe9ea" stroke="#ffe9ea" stroke-width="9" stroke-linejoin="round">${PRINT}</g>
  <g mask="url(#creases)"><g fill="${DEEP}">${PRINT}</g><g fill="${RED}" transform="translate(150 108) scale(.9 .84) translate(-150 -108)">${PRINT}</g></g>`);
