# Flirt & Match

A match-3 game with a dating story, for ages 16+. Match dating items to beat levels and
earn gold for power-ups. Every 15 levels is a chapter about meeting someone new, dating
and having fun together. Every character is an adult.

## Run it

```sh
npm install
npm run dev     # play at the address it prints
npm test        # check the rules
npm run build   # the page in dist/index.html, and the story's pictures in dist/story/
npm run lessons     # checks the lessons, and finds seeds for them
npm run difficulty  # how often a casual player beats each level, or only some: -- 4 15
```

## How it is laid out

- `src/core/`: the rules, with no drawing. `Board.swap()` settles the whole board and returns the steps it took.
- `src/view/`: PixiJS. `BoardView` plays those steps back, `effects.ts` draws blasts and sparkles, `shockwave.ts` works out how a blast pushes the pieces around it, `icons/` holds the icons, `art.ts` puts them together with the badges and numbers that are drawn in code, and `sound.ts` makes the sound effects in code, so there are no audio files.
- `src/core/level.ts`: goals, move limits, winning and losing. `src/core/levels.ts` lists the chapters, and `src/core/chapters/` has 15 levels in each.
- `src/main.ts`, `src/ui.ts`, `src/storage.ts`: the level map, dialogs and saved game.
- `src/lang/`: the Turkish words, and what picks the language.
- `tools/`: a simulated casual player, used to set the move limits.

## The loading screen

It is in `index.html`, with its styles, pictures and font in `src/loading/`. The page holds the whole game except the story's pictures, a few megabytes, so `vite.config.ts`
puts the loading screen at the start of it and the code at the end. The screen shows while the rest is still arriving, so keep `src/loading/`
small. `lobster.woff2` there has only the letters of the title: make it again with `pyftsubset` if the name changes.

## Special pieces

| Match | Earns | Clears |
| --- | --- | --- |
| 2x2 square | Wings | The four items beside it, then one elsewhere by flying to it |
| 4 in a line | Arrow | A whole row or column |
| L or T | Firework | The 3x3 around it, then again after everything falls |
| 5 in a line | Disco ball | Every item of the kind it is swapped with, or the commonest when tapped |

Tap a special piece to set it off, swap it with a neighbour that makes no match, or swap two together for a bigger blast. Wings swapped with
an arrow or a firework carry its power to where they land. An arrow swapped with a firework
fires three rows at once. New items fall, and then it fires three columns at once. A disco ball's beams go out one by one, clockwise, each in its own colour.
Swapped with another special piece, each beam turns its item into that piece, and once all have turned they go off one after another.
Two disco balls swapped together merge into one big ball (`src/view/discoBall.ts` draws it turning), which swivels a rainbow laser over the board, item by item and row by row from the top.
Each item a beam clears also hits the obstacles beside it, as a match would: walls, ivy, gift boxes, cakes, balloons, rivals and dark squares.

## Lessons

A level that brings something new starts with a lesson on its own board: a hand shows a move or two, everything else is dimmed or hidden, and
only that move works. A step without a move has a Continue button. After the last move the rest of the page fades in, and the player goes on from the same
board. `src/core/lessons.ts` has one for each thing the game teaches, by level number. Moves in a lesson are free, but what they clear counts, and a
lesson never wins its level. It can be skipped. It plays the first time a player opens the level, and every time from "Play any level". Boosts are
put on the board when it is over. Those levels have one goal each.

A lesson's board always starts the same, from its seed, and new items are left to chance once it is over. `npm run lessons` tells whether every move still
does what the coach says, and finds a new seed if not, so run it after changing a lesson, its level or the rules. What each move has to do is in `tools/lessons.ts`.

## Combos

`src/core/combo.ts` decides how big a combo was and holds the messages. A move counts from three cascades or 15 items cleared.
From five cascades, 28 items, or any two special pieces swapped together, huge lips kiss the board before the message.
From six cascades or 40 items, `src/view/cupid.ts` plays instead: a huge heart beats, Cupid's arrow hits it, and it bursts into little hearts.

`src/view/glassText.ts` paints combo messages and the end of a level as glossy glass in the Lobster font, and `src/view/glassLetters.ts` works out how the light falls on them. It takes a while, so they are painted bit by bit ahead of time, while the board is still.

## The end of a level

`src/view/finale.ts` plays "Level complete!" with the stars earned, or "Out of moves!", after a last combo has finished.
A tap or Enter skips ahead. A win's message stays on the board with the gold earned under the stars, and a panel with the buttons that lead on slides up in place of the power-ups. A loss opens a dialog. Level 15 of each chapter says "Chapter complete!".

Curtains (`src/curtain.ts`) then close over the board from both sides. They part on the next level's picture, or on the map, once it is ready behind them. Play fades from the picture to the level.

## The city

The level map is a city that runs upwards, with a district for each girl. `src/city/places.ts` gives each level the place its story visits, `src/city/buildings.ts` draws the places, `src/city/homes.ts` draws the homes and trees in between, `src/city/layout.ts` bends the road and finds everything a free spot off the streets, `src/city/glass.ts` and `src/city/metal.ts` paint what the level numbers stand on, and `src/city/signs.ts` holds the big signs on the roofs. The city ends with the chapter the player has reached, so later ones stay hidden until they open. Places the player hasn't reached have no colour. They are drawn as they come near the screen, so a phone never has to draw all 300 at once.

## Obstacles

| Obstacle | What it does | Cleared by |
| --- | --- | --- |
| Bubble | Floats round the item on its square, and stays there while items come and go | Clearing the item inside |
| Love lock | Stops an item from being swapped | A match that includes the item, or a blast. The item stays |
| Stone wall | Fills a square, and items drop past behind it | A match beside it, or a blast. Walls with no cracks take two hits |
| Ivy | Fills a square like a wall, and spreads to one item beside it after a move that clears none. From level 91 | A match beside it, or a blast |
| Gift box | Fills a square like a wall, with an item inside | Three matches beside it or blasts, a layer of paper each. The item stays |

Levels place them with a small map, `layout` in `src/core/chapters/`. Wings fly to whichever obstacles the level asks for.

## Portals

From level 16, a level can have up to three pairs of portals. An item that falls into the end at the foot of a square comes out of the
end at the top of another, in the same colour. Lines of energy run the way the items go. A level can ask for a number of items to be sent through, and each trip through a portal counts.

Levels place them with a second map, `portals`, explained in `src/core/portals.ts`. `Board.routes` holds the squares items
fall through in order, which are the columns when a level has no portals.

## Separate sections

From level 31, gaps (`#` in a level's `layout`) can split the board into sections. Items can't be swapped across a gap, but
they drop past it, and wings, arrows and portals reach over it. `Board.sections` lists the parts, and `panels.ts` outlines
each one so that it is drawn as a glass panel of its own. New items are picked so that they
leave moves in the part they land in. A part that still runs out of moves is shuffled by itself. That happens most in small parts that are filled
from the part above, so keep those to 15 squares or more, or use five kinds of items.

## Golden portals

From level 46, golden portals (`*` in a level's `portals` map) feed the top of a column. They are drawn as domes
standing on the board's top edge, outside it, and the board leaves room for them. Each counts down four moves, two
the first time, and then shows a star. The next item it drops is an arrow, a firework or wings. Power-ups don't move the count.

## Bouquets

From level 61, a level can ask for bouquets (`@` in its `layout`) to be delivered. A bouquet falls and swaps like an item, but
never matches, and nothing can clear it. It is handed over when it reaches the last square of its route, marked with a golden step.

## Sushi belts

From level 76, a level can have belts (`belts` in the level, one arrow per square: `>`, `<`, `^` or `v`). After every move, once
the board has settled, each belt carries its items one square along, and any matches that makes are cleared. The item at the end of
a belt comes back at its start, and a belt can also go round in a loop. Locked items and bouquets ride along. Power-ups are not
moves, so they leave the belts still. The rules are in `src/core/belts.ts`.

## Ivy

A level that asks for ivy wants all of it gone, so a square it spreads to adds one to the goal. It never covers special pieces,
locked items, bouquets, belts or the last move in a section, and stops when it fills a quarter of a section. Power-ups are not moves, so it does not
spread after them.

## Dark squares

From level 106, `d` in a `layout` is a dark square. It hides the item on it, but that item still falls, swaps and matches. A match
beside it, or anything that clears the square, lights it for good. Hints point to a move the player can see if there is one.

## Keys and doors

From level 121, `D` in a `layout` is a shut door and `k` puts a key on an item. A door fills its square, and nothing can hit it.
Clearing the item with a key, in any way, opens the nearest set of doors: all those that join up. Every set needs a key of its own.

## Party cakes

From level 136, four `C`s in a square in a `layout` are a cake of eight slices. A match beside a quarter of it, or a blast that hits
one, takes a slice. Each quarter counts once a step, so a match along one side can take two. When the last slice goes, the cake
clears and hits everything on the board once. Cakes need a square between them.

## Balloons

From level 151, `b` in a `layout` is a balloon. After every move, once belts have run, each one goes up a square and changes places
with what was there. Walls and other things that stay put hold it down. A match beside it or a blast pops it. One that is still
there at the top, or under a gap, changes places with an item at the bottom of a column in its section, so none is ever lost.

## Alarm clocks

From level 166, `1` to `9` in a `layout` is an item with an alarm clock that rings after twice that many moves. It falls, swaps and
matches like any item, and clearing it turns the clock off. Every move takes one off each clock, and the level is lost as soon as one
gets to zero. Power-ups are not moves, so they cost no time. Bought moves are added to every clock, and unlimited moves stop them all.

## Ice rink

From level 181, a level can have ice (`ice` in the level, `=` for each square). An item swapped onto ice slides on the same way until
it makes a match, the ice ends, or something that can't be swapped is in front of it. The items it passes each move back a square,
and any matches they make are cleared once it stops. So it matters which of two items is pushed, and `findMoves` lists both ways when
they differ. Two special pieces still go off together where they meet, and the Switch power-up never slides. The rules are in
`src/core/matches.ts`.

## Secret diaries

From level 196, `m`, `n`, `p`, `q`, `r` and `s` in a `layout` are diaries with a rose, coffee, letter, chocolates, teddy bear or ticket
on the cover. A diary stays put like a wall. It opens when the item on its cover is cleared right beside it, by a match
or a blast. Hitting the diary itself does nothing, except with the hammer, which opens any of them.

## Ferris wheel

From level 211, a level can have wheels (`wheels` in the level, a letter for every square of each one). A wheel is a square with an
even number of squares a side. After every third move, once the board has settled and belts have run, all wheels make a quarter turn
clockwise with everything on them, and any matches that makes are cleared. The number on the hub is the moves left. Bubbles and dark
squares belong to the board, so they stay. Power-ups are not moves, so they don't count. The rules are in `src/core/wheels.ts`.

## Dance partners

From level 226, `u`, `v` and `w` in a `layout` are dance partners, two of each letter. They are items like any other, but when one is
cleared, in any way, its partner is cleared a moment later wherever it is. That counts as clearing the item, so it can open a diary or
set off whatever else the item carries, and both count towards the goal.

## Love potions

From level 241, `t` in a `layout` is an item with a love potion. After every move, once the board is quiet, the item turns into the one
shown in its bottle, and the bottle shows a new one. That can make a match by itself. Potions work before belts, wheels and balloons
move, and not after a power-up. Clearing the item in any way clears its potion.

## The rival

From level 256, `R` in a `layout` is a rival. They fill a square, never fall, and need three hits from matches beside them or blasts.
After every move in which they weren't hit, once balloons have floated, a rival steps onto a plain item beside them. That item is gone
and doesn't count towards a goal, and the square they left fills up from above. They never step on special pieces, items that carry
something, belts or wheels, and stay put when a power-up is used.

## Moving portals

From level 271, a level can list more places for its portals in `jumps`, each a map like `portals`. After every three moves
(`JUMP_EVERY`), once everything else has settled, the portals go to the next one, and after the last back to the first. Items don't move
until something is cleared, and then they fall along the new routes. Every map has to follow the same rules as a level's `portals`. Golden
portals stay where `portals` puts them, so `jumps` leaves them out.

## The love meter

From level 286, a level with a `drain` has a love meter. It holds 100, starts half full, gains 2 for every item cleared, and loses its
`drain` after every move. The level is lost if it runs empty. A `love` goal is met when it has been full once. Power-ups fill it without
draining it, unlimited moves stop the drain, and bought moves top it up to half.

## Gold, power-ups and boosts

`src/core/shop.ts` holds every price and reward.

- A first win pays 50 gold, whatever the level or the stars. A replay pays 15, plus 10 for each new star. A video after a win doubles what it paid, once.
- **Power-ups** are used during a level and never cost a move: Hammer, Switch, Mixtape, Five moves and Unlimited moves.
- **Boosts** are picked before a level: Wings, Arrow, Firework or Disco ball, one for each special piece. Each shows how many the player has, or a checkmark once it is picked, and tapping one with none left opens a pop-up that sells as many as the gold is enough for. Without enough for one, it offers a video for 100 gold, once for each level played.
- Bought moves don't count towards stars, and a level beaten with unlimited moves earns one star.
- Unlimited moves is sold for gold only. Keep it out of gifts, rewards and real-money offers.

## Story

Every level opens on a picture that fills the screen, with the goals, the boosts and Play below it. Trying again after a loss skips the picture. Beating the level adds the picture to the album behind the Album button on the map, and beating a chapter's last level unlocks the next girl.

- `src/story/girls.ts`: the 20 girls, one a chapter, with their ages, jobs, looks and clothes. Everyone is an adult, and the pictures stay romantic and never sexual.
- `src/story/scenes.ts`: the scene before each level. Chapters 1 and 2 have drawings, and `later.ts` has the words for chapters 3 to 20. Chapter 3 has finished art, and the later words show alone until they get a picture.
- `src/story/figure.ts`, `places.ts`, `props.ts`: the drawings, made in code in a comic-book style. `ink.ts` has the ink lines and brush strokes they share. To use finished art for a level, add `src/story/pictures/7.webp` (or `.jpg`, `.png`, `.svg`), named by level number. Make it 3:4, and save it at about 810x1080 so the game stays small.
- `src/story/endings/`: an animation that fills the screen once a girl's last level is beaten. It is an MP4 video or an animated WebP named by chapter, so `1.webp` ends Mia's story, `2.mp4` ends Leila's and `3.mp4` ends Ingrid's. A video is sharper and far smaller. Save it at 720x1280 without sound, because it plays muted. Once all of a girl's photos are in her album, a button below them plays it again in a pop-up.
- `src/ads.ts`: the video a player watches before a photo or an ending can be downloaded, or for gold, or to double the gold of a win. It is a stand-in with a countdown until the game has an ad service, which replaces `watchVideo`. A photo or an ending stays unlocked once its video is watched.
- `src/download.ts`: saves a photo to the device as a JPEG, and an ending as the file it is.

The pictures and endings are files of their own in the build, so the page stays small however many there are. `src/story/ahead.ts` loads each one
before it is needed: the next level's picture while a level is played, and the ending during a chapter's last level.

The story knows levels only by number, so levels can change without touching it.

## Looks

The settings offer three looks for the level numbers and the top bar: Glass, Metal and Plain. They are listed in `src/city/looks.ts`,
and the pick is kept with the saved game. The main buttons have three styles of their own, Glossy, Metallic and Flat, drawn in `src/style.css`.

## Voice

A woman says a combo message as it appears, if it has a clip in `src/view/voices`. The others show without a voice. A clip is an MP3 named
after its message, so `well-hello.mp3` goes with "Well, hello!". A longer clip keeps its message on screen until it ends.
"Combo voiceovers" in the settings turns the voice off and leaves the other sounds on.

It is in English only, so with another language the messages show without it, and the settings leave out the voiceover switch. Clips in Turkish
go in `src/view/voices/tr/`, named after the English message, and the switch comes back by itself.

## Languages

The game is in English and Turkish. It starts in the language of the device, and the settings have a choice that is kept with the saved game.

The code is written in English, and `src/lang/` looks the Turkish up by the English words: `tr.ts` has the screens, `trContent.ts` the levels, lessons, shop
and city, and `trStory.ts` the girls and captions. Use `t()` for the words of a screen, which the type check wants translated, and `tr()` for text that comes from the levels or the
story. After changing any English text, change its Turkish too. `tests/language.test.ts` lists what is missing. Goals are put together in `src/ui.ts`, because
Turkish puts the verb last. Words in `index.html` are marked with `data-t`, or `data-t-label` for a label.

## Settings for testing

The home button at the other end of the top bar leaves a level for the map, and the level can be continued from there. The gear opens the settings. Under "For testing", "Unlock all albums" shows every photo of every girl without touching the levels beaten,
and "Set gold" gives any amount up to 999,999. "Open the test level" is a board with no move limit that is never won or lost, and that
leaves the saved game alone. Its tray puts any special piece on the item tapped next, and has a free Hammer, Switch and Mixtape. Its list
picks the board: pairs of special pieces, a plain board, the obstacles, or the mechanic of a later chapter. Alarm clocks and the love meter
are left out, because all they do is end a level. The boards are in `src/core/practice.ts`.
"Play any level" lists all 300 and starts the one you tap at once, without its picture or boosts. Such a level earns no stars or gold and
doesn't move the story on, and a level left half way is still there to continue. Power-ups used in it are spent.
Take all four settings out of `settingsHtml` in `src/ui.ts` before the game is released.

## Branches

Each feature is built on its own `feature/...` branch.
