# Fashion Match Makeover

A match-3 game with fashion items. Match skirts, hats, shoes and bags, earn gold,
buy clothes and dress your character.

## Run it

```sh
npm install
npm run dev     # play at the address it prints
npm test        # check the rules
npm run build   # one self-contained page in dist/index.html
```

## How it is laid out

- `src/core/`: the rules, with no drawing. `Board.swap()` settles the whole board and returns the steps it took.
- `src/view/`: PixiJS. `BoardView` plays those steps back, `effects.ts` draws blasts and sparkles, and `art.ts` holds the placeholder art.
- `src/main.ts`, `src/storage.ts`: the score, buttons and saved game.

## Special pieces

| Match | Earns | Clears |
| --- | --- | --- |
| 4 in a line | Zipper | A whole row or column |
| L or T | Gift box | The 3x3 around it |
| 5 in a line | Disco ball | Every item of the kind it is swapped with |

Swap two special pieces together for a bigger blast.

## Branches

Each feature is built on its own `feature/...` branch.
