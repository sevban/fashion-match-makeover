import { LATER } from './later';
import type { Mood, Pose } from './figure';
import type { PlaceName } from './places';
import type { PropName } from './props';

/** What a picture drawn in code shows. */
export interface Drawing {
  place: PlaceName;
  outfit: 'work' | 'casual' | 'party';
  mood: Mood;
  pose: Pose;
  prop?: PropName;
  /** Tinted sunglasses, for a sunny day. */
  shades?: boolean;
  /** How far to the side the character stands. Leave it out for the middle. */
  x?: number;
}

export interface Scene extends Partial<Drawing> {
  /** What happens, told to the player. Two short sentences at most, so it fits a phone. */
  text: string;
}

/**
 * The picture after each level, a list of 15 for each girl in the order of GIRLS.
 * Each story meets, starts dating and then has fun together, and is complete in itself.
 */
export const SCENES: Scene[][] = [
  // Mia. Rain, a love lock and a gift box turn up on the levels where those obstacles first appear.
  [
    { place: 'cafe', outfit: 'work', mood: 'smile', pose: 'wave', x: -34, text: 'You step into a little café. The barista looks up and smiles.' },
    { place: 'cafe', outfit: 'work', mood: 'wink', pose: 'hold', prop: 'coffee', text: 'Her name is Mia. She draws a heart on your cup and calls it standard service.' },
    { place: 'cafe', outfit: 'work', mood: 'laugh', pose: 'rest', x: 36, text: 'You order a third coffee just to stay. She has been counting.' },
    { place: 'street', outfit: 'casual', mood: 'smile', pose: 'umbrella', text: 'It pours at closing time. Mia has one umbrella and an idea.' },
    { place: 'cafe', outfit: 'work', mood: 'shy', pose: 'hold', prop: 'letter', text: 'She hands you a note with the bill. It is her phone number.' },
    { place: 'bridge', outfit: 'casual', mood: 'soft', pose: 'show', prop: 'lock', x: -46, text: 'Your first date is a walk. You leave a love lock on the bridge.' },
    { place: 'cinema', outfit: 'casual', mood: 'wow', pose: 'hold', prop: 'popcorn', text: 'Film night. She cries at the cartoon and blames the popcorn.' },
    { place: 'golf', outfit: 'casual', mood: 'laugh', pose: 'cheer', x: -10, shades: true, text: 'Mini golf. She wins by nine and does a lap of honour.' },
    { place: 'studio', outfit: 'casual', mood: 'shy', pose: 'show', prop: 'brush', x: 40, text: 'She shows you her paintings. One of them is a heart with your name on the back.' },
    { place: 'fair', outfit: 'casual', mood: 'laugh', pose: 'hold', prop: 'teddy', x: -22, text: 'You win her a teddy at the fair. It only takes eleven tries.' },
    { place: 'home', outfit: 'casual', mood: 'wow', pose: 'hold', prop: 'gift', text: 'It is her birthday. She unwraps your present slowly, just to tease you.' },
    { place: 'kitchen', outfit: 'casual', mood: 'wink', pose: 'hold', prop: 'pan', x: 48, text: 'You cook together. Dinner survives. The pan does not.' },
    { place: 'concert', outfit: 'party', mood: 'laugh', pose: 'cheer', text: 'Her favourite band, front row. She knows every word.' },
    { place: 'beach', outfit: 'casual', mood: 'soft', pose: 'chin', x: 38, text: 'You walk along the beach until the sun goes down. Nobody wants to go home.' },
    { place: 'rooftop', outfit: 'party', mood: 'dreamy', pose: 'hold', prop: 'rose', x: 30, text: 'Dinner on the roof, under the stars. “Best third coffee I ever poured,” she says.' },
  ],
  // Leila.
  [
    { place: 'airport', outfit: 'work', mood: 'wow', pose: 'hold', prop: 'suitcase', x: -30, text: 'You both reach for the same blue suitcase. Hers is the one full of lenses.' },
    { place: 'cafe', outfit: 'work', mood: 'laugh', pose: 'hold', prop: 'coffee', x: 36, text: 'Leila buys you a coffee to say sorry. Then she shows you forty photos of one goat.' },
    { place: 'town', outfit: 'casual', mood: 'wink', pose: 'hold', prop: 'map', x: -30, shades: true, text: 'You offer to show her the town. You are lost in four minutes.' },
    { place: 'market', outfit: 'casual', mood: 'wow', pose: 'hold', prop: 'noodles', text: 'Night market. She orders the spiciest bowl they have and regrets it bravely.' },
    { place: 'bridge', outfit: 'work', mood: 'laugh', pose: 'hold', prop: 'camera', x: 44, text: 'She takes your picture on the bridge. You blink in all nine.' },
    { place: 'mountain', outfit: 'work', mood: 'soft', pose: 'hold', prop: 'letter', x: -40, text: 'She is away for a week, but a postcard comes. “Good view. Better with you in it.”' },
    { place: 'airport', outfit: 'work', mood: 'laugh', pose: 'cheer', text: 'She lands at midnight. You are there with a sign, and her name spelled wrong.' },
    { place: 'kitchen', outfit: 'casual', mood: 'wink', pose: 'hold', prop: 'pan', x: 46, text: 'She cooks her grandmother’s recipe. The secret ingredient stays secret.' },
    { place: 'beach', outfit: 'casual', mood: 'smile', pose: 'wave', x: 20, shades: true, text: 'A whole day by the sea. For once the camera stays in the bag.' },
    { place: 'mountain', outfit: 'casual', mood: 'dreamy', pose: 'hold', prop: 'coffee', x: -44, text: 'You climb a hill for the sunrise. She carried the coffee, so you kept up.' },
    { place: 'camp', outfit: 'work', mood: 'wow', pose: 'chin', x: 24, text: 'A night under the stars. You share the marshmallows with a very bold owl.' },
    { place: 'home', outfit: 'casual', mood: 'smile', pose: 'hold', prop: 'map', x: -34, text: 'It rains all day. You mark every place you want to see together.' },
    { place: 'concert', outfit: 'party', mood: 'laugh', pose: 'cheer', text: 'Leila never dances in public. Tonight does not count, she says.' },
    { place: 'gallery', outfit: 'party', mood: 'shy', pose: 'rest', text: 'Her first exhibition. Everyone stops at the photo of you blinking.' },
    { place: 'rooftop', outfit: 'party', mood: 'dreamy', pose: 'hold', prop: 'rose', x: 34, text: 'She has unpacked her bag at last. “I found my favourite place,” she says.' },
  ],
  // The rest are words only so far.
  ...LATER.map((captions) => captions.map((text) => ({ text }))),
];
