# Match 3 Dating

A match-3 game with a dating story, for ages 16+. Match dating items to beat levels and
earn gold for power-ups. Every 15 levels is a chapter about meeting someone new, dating
and having fun together. Every character is an adult.

## Run it

```sh
npm install
npm run dev     # play at the address it prints
npm test        # check the rules
npm run build   # one self-contained page in dist/index.html
npm run difficulty  # how often a casual player beats each level, or only some: -- 4 15
```

## How it is laid out

- `src/core/`: the rules, with no drawing. `Board.swap()` settles the whole board and returns the steps it took.
- `src/view/`: PixiJS. `BoardView` plays those steps back, `effects.ts` draws blasts and sparkles, `shockwave.ts` works out how a blast pushes the pieces around it, `art.ts` holds the placeholder art, and `sound.ts` makes the sound effects in code, so there are no audio files.
- `src/core/level.ts`: goals, move limits, winning and losing. `src/core/levels.ts` lists the chapters, and `src/core/chapters/` has 15 levels in each.
- `src/main.ts`, `src/ui.ts`, `src/storage.ts`: the level map, dialogs and saved game.
- `tools/`: a simulated casual player, used to set the move limits.

## Special pieces

| Match | Earns | Clears |
| --- | --- | --- |
| 2x2 square | Wings | The four items beside it, then one elsewhere by flying to it |
| 4 in a line | Arrow | A whole row or column |
| L or T | Firework | The 3x3 around it, then again after everything falls |
| 5 in a line | Disco ball | Every item of the kind it is swapped with, or the commonest when tapped |

Tap a special piece to set it off, swap it with a neighbour that makes no match, or swap two together for a bigger blast. Wings swapped with
an arrow or a firework carry its power to where they land.

## Combos

`src/core/combo.ts` decides how big a combo was and holds the messages. A move counts from three cascades or 15 items cleared.
From five cascades, 28 items, or any two special pieces swapped together, huge lips kiss the board before the message.

## Obstacles

| Obstacle | What it does | Cleared by |
| --- | --- | --- |
| Puddle | Lies under an item | Clearing the item on top |
| Love lock | Stops an item from being swapped | A match that includes the item, or a blast. The item stays |
| Stone wall | Fills a square, and items drop past behind it | A match beside it, or a blast. Walls with no cracks take two hits |
| Gift box | Fills a square like a wall, with an item inside | Three matches beside it or blasts, a layer of paper each. The item stays |

Levels place them with a small map, `layout` in `src/core/chapters/`. Wings fly to whichever obstacles the level asks for.

## Portals

Levels 16 to 30 have up to three pairs of portals. An item that falls into the dark end comes out of the bright end in the
same colour. A level can ask for a number of items to be sent through, and each trip through a portal counts.

Levels place them with a second map, `portals`, explained in `src/core/portals.ts`. `Board.routes` holds the squares items
fall through in order, which are the columns when a level has no portals.

## Gold, power-ups and boosts

`src/core/shop.ts` holds every price and reward.

- A first win pays 50 gold plus 10 a star, and the last level of a chapter pays 150 more. A replay pays 15, plus 10 for each new star.
- **Power-ups** are used during a level and never cost a move: Kiss, Switch, Mixtape, Five moves and Unlimited moves.
- **Boosts** are picked before a level: Three moves, Arrow and firework, or Disco ball.
- Bought moves don't count towards stars, and a level beaten with unlimited moves earns one star.
- Unlimited moves is sold for gold only. Keep it out of gifts, rewards and real-money offers.

## Branches

Each feature is built on its own `feature/...` branch.
