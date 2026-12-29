# Season Quest · 0.3.0

**Status:** new game, whole story playable. Not published. Not tested on a real Cubby. Version 0.1.0 was a one-battle preview and was never published.

## Run it

In this folder, run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html

Arrows move, Z is A, X is B, Enter pauses. Add a word to the address to jump ahead (this replaces the browser's save): `#start`, a battle word (`#meadow #brook #hollow #quarry #shore #woods #ridge #harvest #lake #blizzard #stair #tower`) or `#done`. `?reset` starts fresh.

## What's in it

- **Travel:** five lands to walk around, each with roaming monsters to run into, treasure chests and a town.
- **Towns:** people to talk to, a weapon shop, an item shop and a shrine for promotions.
- **Battles:** 12 story battles and 5 kinds of roaming battle on a grid. Move, then attack, use a special, use an item, or rest. Every attack is a sum: plus, take away, times, then two steps.
- **Growing:** eight friends each earn their own experience and levels, with two promotions at level 20 and two choices each time.
- The story is told in pictures and by a narrator. There is nothing to read. Nobody can lose.
- Each player types the hero's name once and can keep three games: open, start new, or throw away.
- In a question, Up reads the sum again and shows dots to count.

The story is in five chapters. The end of each land returns to the title, and A carries on.

## Checked

| Check | Result |
|---|---|
| `node --test` | All 17 test files pass, none skipped |
| Whole story in the real page | All 12 story battles finished by the scripted player in the browser, on the game's own clock rather than in real time. No errors or missing sounds |
| Offline | That run was made with the web server switched off after loading |
| Story can always be finished | Scripted runs from start to end: careful player (6 seeds), one that often misses (4), one that never shops or promotes (2). A-only in menus and battles: first land, 60 seeds |
| Clumsy play | Random presses from every starting word, then finished from there |
| Old save | A 0.1.0 save that won the first battle carries on at battle two. An unfinished one starts the story again. A real 0.2.2 save keeps everything, asks for a name, and becomes the first of three games |
| Screens | Looked at screenshots of the title, lands, towns, shops, shrine, team page, battles, sums, results and some story pictures |
| Saves | Tests for naming, renaming, a new game, switching, throwing one away, and a write that fails |
| Cover and trailer | 1620 x 1080, title below the store's back button. 720 x 480, 34 seconds, real play with music and one line from the wizard, ends on the title. Looked at frames throughout |
| Size | 118 installed files (limit 120), about 25 MB |
| Speed | Under 0.5 ms a frame on average on a Mac |

## Only covered by automated tests

Idle play, pausing, quitting, damaged saves, every button on every kind of screen, and the nap when the whole team is dizzy (not seen on screen).

## Not checked

- Real Cubby screen, buttons, speaker, speed and memory. The two map pictures are large (1224 x 3216 and 1800 x 3840, about 43 MB decoded), so watch memory and start-up time.
- A real child, or any person playing it through in real time. Difficulty and pacing come from scripted players only.
- Sound was measured for loudness and length, not listened to by the builder.

## Known issues

- Two pages have music but no spoken line: the brook battle and Thimble joining. The sound service declined to record them.
- The hero's name shows on screen but is not spoken.
- Careful players finish with several hundred coins unspent.
- The simulators in `tools/balance` describe the pitch and the first preview, not this version.
- With 118 files, new sounds or pictures must be packed into existing ones.

## Different from the pitch

The user asked on 2026-12-28 for towns, stores, items, free travel and experience like Shining Force. That overrides the pitch's "no shops, money or equipment". These follow from it or were the builder's choice, and only the first group was asked for:

- **Asked for:** walking maps, towns, weapon and item shops, coins, per-character experience and levels.
- **Asked for in 0.2.1:** icons faint behind the numbers, and the after-battle page with stats, experience and a bag, dark gray squares showing how far an attack or special reaches, and always choosing the enemy to hit.
- **Asked for in 0.3.0:** the old wizard and his voice, the hero's name, several saves. The user wanted the name taken from the Cubby profile. The kit offers no way to do that, so the player types it once.
- **Builder's choice:** three games for each player; the wizard's name; items sometimes won in battle; hearts rise every second level; treasure chests and berries; promotions happen at a town shrine; a four-way command menu; a chapter end after each land; step counts changed, so in First Meadow Rowan has 4 steps and can first attack on turn two, not the 3 steps and turn three approved for the preview; the floor that swaps seasons in battle 11 was dropped; cracks only multiply by 2 or 3; the narrator reads "plus two" rather than the whole sum, the first time each sign appears and when Up is pressed.
- Music stops while the narrator speaks. The kit's own sound tests fail at random when voice clips are played as effects.

`PITCH.md` has not been changed.

## Where the art, music and voices came from

Pictures: OpenAI image generation through ChatGPT; prompts are in `art/recipes/`. Music and the synthetic narrator: OpenAI sound generation through ChatGPT; see `audio/source/README.md`. No outside art or recordings. Use is under the applicable OpenAI terms.
