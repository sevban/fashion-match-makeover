import type { Look, Outfit } from './figure';

/** Everyone you can date is an adult, so `age` is part of the record and a test checks it. */
export interface Girl {
  name: string;
  age: number;
  job: string;
  /** Shown when she is unlocked. */
  about: string;
  look: Look;
  work: Outfit;
  casual: Outfit;
  party: Outfit;
}

/** In chapter order: one girl for every 15 levels. Each job suits the mechanic planned for her chapter. */
export const GIRLS: Girl[] = [
  {
    name: 'Mia', age: 26, job: 'Barista and painter', about: 'Quick to tease, slow to admit she likes you.',
    look: { skin: '#ffd9bd', hair: 'waves', fringe: 'side', hairColor: '#e0301e', eyes: '#3d8f5f', lips: '#d8415f', extras: ['freckles'] },
    work: { cut: 'apron', color: '#fff0e2', second: '#c4304f' }, casual: { cut: 'jacket', color: '#3f6fb5', second: '#fff0e2' }, party: { cut: 'dress', color: '#1f7a5c', second: '#ffd34d' },
  },
  {
    name: 'Leila', age: 28, job: 'Travel photographer', about: 'Always has a bag packed. This time she is looking for a reason to stay.',
    look: { skin: '#d99a6c', hair: 'curls', fringe: 'middle', hairColor: '#3a2018', eyes: '#7a4a20', lips: '#c23a55', extras: ['hoops', 'freckles'] },
    work: { cut: 'jacket', color: '#7a8a4a', second: '#fff4ec' }, casual: { cut: 'tee', color: '#ff8a4a', second: '#fff4ec' }, party: { cut: 'dress', color: '#c4304f', second: '#ffd34d' },
  },
  {
    name: 'Ingrid', age: 31, job: 'Architect', about: 'Plans everything twice. You were not in the plan.',
    look: { skin: '#ffe2cf', hair: 'bob', fringe: 'bangs', hairColor: '#e9c46a', eyes: '#3f7fc4', lips: '#c93d56', extras: ['glasses'] },
    work: { cut: 'jacket', color: '#33415f', second: '#ffffff' }, casual: { cut: 'sweater', color: '#e8d7c3', second: '#c4304f' }, party: { cut: 'dress', color: '#2f4f9f', second: '#dfe6f2' },
  },
  {
    name: 'Amara', age: 27, job: 'Stage magician', about: 'Can make anything vanish except her blush.',
    look: { skin: '#8d5634', hair: 'curls', fringe: 'side', hairColor: '#3a1a28', eyes: '#5a3015', lips: '#b3244a', extras: ['studs'] },
    work: { cut: 'jacket', color: '#5f27b0', second: '#ffffff' }, casual: { cut: 'tee', color: '#ffc533', second: '#5f27b0' }, party: { cut: 'dress', color: '#8443e0', second: '#ffd34d' },
  },
  {
    name: 'Rosa', age: 25, job: 'Florist', about: 'Says it with flowers, then says it again out loud.',
    look: { skin: '#e8b088', hair: 'braid', fringe: 'side', hairColor: '#4a2418', eyes: '#6a4a1c', lips: '#d8415f', extras: ['flower'] },
    work: { cut: 'apron', color: '#ffd9e4', second: '#2f9e63' }, casual: { cut: 'dungarees', color: '#fff4ec', second: '#4f7fc0' }, party: { cut: 'dress', color: '#ff6f91', second: '#ffffff' },
  },
  {
    name: 'Yuki', age: 29, job: 'Sushi chef', about: 'Calm hands, sharp knives and a very dry sense of humour.',
    look: { skin: '#ffe0c4', hair: 'bun', fringe: 'bangs', hairColor: '#1f1a2e', eyes: '#4a2f22', lips: '#d03a4f', extras: [] },
    work: { cut: 'shirt', color: '#f4f6fb', second: '#33415f' }, casual: { cut: 'sweater', color: '#5fa8a0', second: '#ffffff' }, party: { cut: 'dress', color: '#33306b', second: '#ff8fb0' },
  },
  {
    name: 'Maeve', age: 30, job: 'Botanist', about: 'Talks to plants. The plants think you should ask her out.',
    look: { skin: '#ffdcc6', hair: 'ponytail', fringe: 'middle', hairColor: '#d8622a', eyes: '#3f9e8f', lips: '#cf4a58', extras: ['freckles', 'glasses'] },
    work: { cut: 'dungarees', color: '#fff0c4', second: '#3f7d4f' }, casual: { cut: 'shirt', color: '#8fc49a', second: '#ffffff' }, party: { cut: 'dress', color: '#2a7d5a', second: '#ffe07d' },
  },
  {
    name: 'Stella', age: 32, job: 'Astronomer', about: 'Works nights, knows every star and still gets lost in town.',
    look: { skin: '#6f4028', hair: 'afro', fringe: 'middle', hairColor: '#24141c', eyes: '#3a2012', lips: '#a8284a', extras: ['hoops'] },
    work: { cut: 'sweater', color: '#2f3f7f', second: '#ffd34d' }, casual: { cut: 'jacket', color: '#b8623a', second: '#fff4ec' }, party: { cut: 'dress', color: '#ffc21f', second: '#ffffff' },
  },
  {
    name: 'Nadia', age: 28, job: 'Escape room designer', about: 'Never gives a straight answer. Leaves excellent clues.',
    look: { skin: '#edc09c', hair: 'bob', fringe: 'side', hairColor: '#5b2a86', eyes: '#5a4a9e', lips: '#a8325f', extras: ['studs'] },
    work: { cut: 'shirt', color: '#4a3a6a', second: '#ffd34d' }, casual: { cut: 'jacket', color: '#2b2438', second: '#ff8fb0' }, party: { cut: 'dress', color: '#6a2bbd', second: '#dfe6f2' },
  },
  {
    name: 'Camille', age: 27, job: 'Pastry chef', about: 'Believes there is no problem that butter cannot solve.',
    look: { skin: '#ffd8c0', hair: 'bun', fringe: 'side', hairColor: '#7d4526', eyes: '#5f7fae', lips: '#d8415f', extras: ['headband'] },
    work: { cut: 'apron', color: '#ffffff', second: '#ff9fbf' }, casual: { cut: 'sweater', color: '#ffb3c9', second: '#ffffff' }, party: { cut: 'dress', color: '#e0284f', second: '#fff4ec' },
  },
  {
    name: 'Zoe', age: 26, job: 'Hot air balloon pilot', about: 'Fears nothing above the ground and karaoke below it.',
    look: { skin: '#f2c29a', hair: 'ponytail', fringe: 'side', hairColor: '#f0b64a', eyes: '#2f8fd8', lips: '#d8515f', extras: ['headphones'] },
    work: { cut: 'jacket', color: '#a65a33', second: '#d5ecff' }, casual: { cut: 'tee', color: '#2f9bff', second: '#ffffff' }, party: { cut: 'dress', color: '#ff7a1c', second: '#ffe07d' },
  },
  {
    name: 'Hana', age: 29, job: 'Morning radio host', about: 'Wide awake at five. Falls asleep in every film.',
    look: { skin: '#ffdcbc', hair: 'long', fringe: 'bangs', hairColor: '#3a2430', eyes: '#5a3a24', lips: '#d23f62', extras: ['headphones'] },
    work: { cut: 'sweater', color: '#ff8fb0', second: '#ffffff' }, casual: { cut: 'dungarees', color: '#ffe07d', second: '#5b6fa8' }, party: { cut: 'dress', color: '#3f6fd0', second: '#ffffff' },
  },
  {
    name: 'Katya', age: 27, job: 'Figure skater', about: 'Graceful on ice. On stairs, less so.',
    look: { skin: '#ffe4d6', hair: 'braid', fringe: 'middle', hairColor: '#f1d9a0', eyes: '#5f9fd8', lips: '#cf4766', extras: ['studs'] },
    work: { cut: 'dress', color: '#7cc6f2', second: '#ffffff' }, casual: { cut: 'sweater', color: '#ffffff', second: '#7cc6f2' }, party: { cut: 'dress', color: '#4a5fc0', second: '#d5ecff' },
  },
  {
    name: 'Priya', age: 31, job: 'Novelist', about: 'Writes love stories. Says you are giving her material.',
    look: { skin: '#b8754a', hair: 'waves', fringe: 'middle', hairColor: '#24161c', eyes: '#4a2814', lips: '#b32a50', extras: ['glasses'] },
    work: { cut: 'sweater', color: '#a3345f', second: '#ffd34d' }, casual: { cut: 'shirt', color: '#ffd9a0', second: '#a3345f' }, party: { cut: 'dress', color: '#d1264d', second: '#ffc933' },
  },
  {
    name: 'June', age: 30, job: 'Fairground engineer', about: 'Keeps the big wheel turning and her toolbox spotless.',
    look: { skin: '#9a6240', hair: 'braids', fringe: 'middle', hairColor: '#2a1820', eyes: '#4a2a14', lips: '#b83a50', extras: ['hoops'] },
    work: { cut: 'dungarees', color: '#ff9440', second: '#3f5f8f' }, casual: { cut: 'jacket', color: '#d8415f', second: '#fff4ec' }, party: { cut: 'dress', color: '#2fa89a', second: '#ffe07d' },
  },
  {
    name: 'Valentina', age: 28, job: 'Salsa teacher', about: 'Will not let you sit this one out.',
    look: { skin: '#d08f60', hair: 'curls', fringe: 'side', hairColor: '#5a2a1c', eyes: '#6a4218', lips: '#d1264d', extras: ['hoops'] },
    work: { cut: 'dress', color: '#e0284f', second: '#ffd34d' }, casual: { cut: 'tee', color: '#fff4ec', second: '#e0284f' }, party: { cut: 'dress', color: '#c4183f', second: '#ffffff' },
  },
  {
    name: 'Celeste', age: 33, job: 'Perfumer', about: 'Remembers people by scent. Yours is coffee and nerves.',
    look: { skin: '#ffdfca', hair: 'waves', fringe: 'middle', hairColor: '#d9d3ea', eyes: '#7a6ac8', lips: '#b3245a', extras: ['studs'] },
    work: { cut: 'shirt', color: '#f0e2ee', second: '#a3568a' }, casual: { cut: 'jacket', color: '#8a5f9e', second: '#fff4ec' }, party: { cut: 'dress', color: '#5a2a8e', second: '#ffc933' },
  },
  {
    name: 'Robin', age: 29, job: 'Chess champion', about: 'Hates losing. Keeps asking you for one more game.',
    look: { skin: '#f6cfae', hair: 'pixie', fringe: 'side', hairColor: '#2f2a3a', eyes: '#4f8f9e', lips: '#c44a5c', extras: ['studs'] },
    work: { cut: 'jacket', color: '#2b2b3a', second: '#f4f4f8' }, casual: { cut: 'sweater', color: '#c4304f', second: '#2b2b3a' }, party: { cut: 'shirt', color: '#2f3a5f', second: '#ffd34d' },
  },
  {
    name: 'Aiyana', age: 34, job: 'Airline pilot', about: 'Has seen every sunset there is and would rather share one.',
    look: { skin: '#c4875c', hair: 'ponytail', fringe: 'middle', hairColor: '#1f1820', eyes: '#4a2c18', lips: '#b83f50', extras: ['studs'] },
    work: { cut: 'jacket', color: '#22305a', second: '#ffffff' }, casual: { cut: 'shirt', color: '#5fb0b8', second: '#ffffff' }, party: { cut: 'dress', color: '#d1583a', second: '#ffe07d' },
  },
  {
    name: 'Eve', age: 30, job: 'Matchmaker', about: 'Has found love for everyone in town but herself.',
    look: { skin: '#ffdcc8', hair: 'waves', fringe: 'side', hairColor: '#c4304f', eyes: '#4f8f6f', lips: '#c4183f', extras: ['beret'] },
    work: { cut: 'sweater', color: '#33203a', second: '#ff5b8d' }, casual: { cut: 'jacket', color: '#ff8fb0', second: '#ffffff' }, party: { cut: 'dress', color: '#ffffff', second: '#e0284f' },
  },
];
