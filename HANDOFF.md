# Season Quest · 0.5.0

**Status:** update from 0.4.0, published 2026-12-29. Not tested on a real Cubby.

## Run it

In this folder, run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html

Arrows move, Z is A, X is B, Enter pauses. Add a word to the address to jump ahead (this replaces the browser's save): `#start`, a battle word (`#meadow #brook #hollow #quarry #shore #woods #ridge #harvest #lake #blizzard #stair #tower`) or `#done`. `?reset` starts fresh.

## New in 0.5.0

- **Every battle is laid out afresh:** a different part of the land or a different side to start from, trees, logs, ponds and thorns in new places, and monsters in other numbers, kinds and squares. Two hundred starts of each of the first four battles gave two hundred different ones.
- **More to walk round.** Trees, logs and pools block the way. Thorns can be stepped through but not stopped on.
- **Fighters hit harder:** Thimble times 1.4, Rowan 1.3, Bristle 1.2.
- **Posy, Ember, Linnet and Crank hit at about 0.6 up close,** and at full strength from a distance. Spells are unchanged.

## Checked

| Check | Result |
|---|---|
| `node --test` | All pass, none skipped. The longest files were run test by test at once instead of through one `node --test` |
| Single battles | 3,019 on the final rules, story and wayside, three levels, careful and careless players: every one finished. An earlier run of 6,363 found five that never ended, because slow friends tried to walk through thorns; fixed |
| Easy, medium and hard | Whole story finished at each by a careful player (2 seeds) and one who misses often: 181 to 200 hits, about as before, and no naps. Every sum has a whole answer of at least 1 |
| Every button at 336 moments | Each one shows something or says no |
| Random mashing between stretches of play | 32 of 32 finished, on easy |
| Old saves | 441 saves written by the real 0.4.0, most of them in the middle of a battle in all five lands, load just as 0.4.0 loads them. 138 from 0.3.0 play on. One 0.4.0 battle opened in the built `play.html` with key presses |
| Speed | On a Mac, laying out a battle takes under 6 ms and a frame well under 1 ms. The frame rate on a real page was not measured for this version |
| Screens | Looked at 28 battlefields across all five lands, and at the menus and cards for close and far attacks |
| Cover and trailer | Cover unchanged from 0.4.0. Trailer re-recorded from 0.5.0: 720 x 480, 37 seconds; looked at 20 frames throughout |
| Size | 120 installed files (the limit), 37 MB of 40 |

## Only covered by automated tests

Idle play, pausing, quitting, damaged saves, and the nap when the whole team is dizzy. Lands two to five were played through by the scripted player outside the browser.

## Not checked

- Real Cubby screen, buttons, speaker, speed and memory. The two map pictures (1872 x 2832 and 1872 x 3792) and the sprite sheet take about 60 MB decoded, more than in 0.3.0, so watch memory and start-up time.
- A real child, or any person playing it through in real time. Difficulty and pacing come from scripted players only.
- Sound was measured for loudness and length, not listened to by the builder.

## Known issues

- Jumping in with a word in the address can log a few drawing errors before the pictures have loaded. 0.4.0 does the same. Players start from the title, where it does not happen.
- The narrator does not read sums aloud on medium and hard: there is no room for more voice files.
- On medium and hard the swords number is the friend's own small number on the bag, results and shop pages, and the bigger one used in the sums during a battle.
- The storyteller's voice sounds a little different in three new lines: leaving the first land, needing something for the road, and Thimble at the boulder. The sound service declined to record them again.
- Two pages have music but no spoken line: the brook battle and Thimble joining.
- The hero's name shows on screen but is not spoken.
- The game is at the limit of 120 files and close to 40 MB, so new sounds or pictures must be packed into existing ones.
- The simulators in `tools/balance` describe the pitch and the first preview, not this version.

## Different from the pitch

The user asked for towns, stores, items, free travel and experience like Shining Force, which overrides the pitch's "no shops, money or equipment". The pitch says there is no difficulty setting; the user asked for one on 2026-12-29. Everything in 0.4.0 was asked for that day, and everything under "New in 0.5.0" after it. In 0.5.0 the builder chose the four kinds of terrain, the exact strengths, and that a dizzy friend gets up after three rounds without a hit. In 0.4.0 these details were the builder's choice: the exact step, defense and use numbers; which sums each level asks in each land; what the five quest items are after the key and the hammer; food giving hearts for the next battle; more experience in later lands, so the last promotion comes before the last battle.

Earlier builder's choices still stand: three games for each player; the wizard's name; treasure chests and berries; promotions at a town shrine; the hero's name typed once, because the kit gives no way to read the Cubby profile; the floor that swaps seasons in battle 11 was dropped; music stops while the narrator speaks.

`PITCH.md` has not been changed.

## Where the art, music and voices came from

Pictures: OpenAI image generation through ChatGPT; prompts are in `art/recipes/`. Music and the synthetic narrator: OpenAI sound generation through ChatGPT; see `audio/source/README.md`. No outside art or recordings. Use is under the applicable OpenAI terms.
