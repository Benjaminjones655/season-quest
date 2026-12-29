# Season Quest · 0.4.0

**Status:** update from 0.3.0, published 2026-12-29. Not tested on a real Cubby.

## Run it

In this folder, run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html

Arrows move, Z is A, X is B, Enter pauses. Add a word to the address to jump ahead (this replaces the browser's save): `#start`, a battle word (`#meadow #brook #hollow #quarry #shore #woods #ridge #harvest #lake #blizzard #stair #tower`) or `#done`. `?reset` starts fresh.

## New in 0.4.0

- **Steps are a stat,** and lower for most friends. Thimble and Moss 2; Rowan, Posy, Bristle and Crank 3; Ember 4; Linnet the elf 5.
- **Four signs everywhere:** heart, boot, swords, shield. Defense is new and softens bonks.
- **Each special attack has its own scene,** and a limited number of uses in a battle, shown as stars under the button. Thimble, Bristle and Crank get 1, most others 2, Posy 3 shared by her spells. Promotions add more.
- **Posy** has a plain attack beside her, and three ranged spells: dart, starburst, and a comet from level 10.
- **The bag** opens with B while travelling. Food, candy, boots, rings and berries can be used there.
- **Easy, medium and hard,** picked when a game begins, after the hero's name. Easy asks exactly the sums the game asked before. Medium is for grades 1 to 2 and hard for grades 3 to 4. Each saved game keeps its own level and shows it on the list. A level cannot be changed in the middle of a game.
- **A new store cover** with much larger lettering and characters. The title screen is the same painting, so it now shows Alder and all four seasons.
- **Quest items:** each land's road is blocked until the item carried by one group of monsters is used: key, hammer, planks, lantern, cog. Thimble tries the boulder first and is too strong for it.
- **Lands are larger** (48 by 32 squares).
- **Between lands** the freed sprite gets a page of its own, then the boat sails across. The title no longer shows until the story ends.
- **Walking up** has a real walk for all eight friends.

## Checked

| Check | Result |
|---|---|
| `node --test` | All pass, none skipped. The longest check, every button on the way through, was run as eight equal parts at once instead of through `node --test` |
| Easy, medium and hard | Whole story finished at each by a careful player and one who misses often, with nearly the same number of hits (about 180) and no naps. Every sum has a whole answer of at least 1. 23,606 easy sums compared with the build before the levels: none different |
| Every button at 337 moments | Each one shows something or says no |
| Story can always be finished | Careful player (6 seeds), one that often misses (4), one that never shops or promotes (2), and random mashing between stretches of play (60 of 60 finished before the levels were added, 32 of 32 since, on easy) |
| Old saves | 138 saves written by the real 0.3.0 open at the same place and play on. Saves from 0.1.0 and 0.2.2 too |
| Real page | The first land played from the title to its end by the scripted player at real speed in the built `index.html?bare`: 59 frames a second, no errors or missing sounds, one slow frame of 1.3 seconds. Then, with the web server switched off, real key presses through the sprite page and the voyage into land two. That was before the levels were added. Since then: 45 seconds of scripted play in the final build at 60 frames a second, slowest frame 18 ms, no missing sounds, and in `play.html` a new game named and started on hard with real key presses. No land has been played through in the browser on medium or hard |
| Screens | Looked at screenshots of every special, menus, bag, quest items, sailing, sprite page, results, all five lands and all upward walks |
| Cover and trailer | New cover, 1620 x 1080, top left clear for the store's back button. The lettering almost touches the top edge. Trailer re-recorded from 0.4.0: 720 x 480, 37 seconds, with a shot of the easy, medium and hard choice; looked at frames throughout |
| Size | 120 installed files (the limit), 37 MB of 40 |

## Only covered by automated tests

Idle play, pausing, quitting, damaged saves, and the nap when the whole team is dizzy. Lands two to five were played through by the scripted player outside the browser.

## Not checked

- Real Cubby screen, buttons, speaker, speed and memory. The two map pictures (1872 x 2832 and 1872 x 3792) and the sprite sheet take about 60 MB decoded, more than in 0.3.0, so watch memory and start-up time.
- A real child, or any person playing it through in real time. Difficulty and pacing come from scripted players only.
- Sound was measured for loudness and length, not listened to by the builder.

## Known issues

- The narrator does not read sums aloud on medium and hard: there is no room for more voice files.
- On medium and hard the swords number is the friend's own small number on the bag, results and shop pages, and the bigger one used in the sums during a battle.
- The storyteller's voice sounds a little different in three new lines: leaving the first land, needing something for the road, and Thimble at the boulder. The sound service declined to record them again.
- Two pages have music but no spoken line: the brook battle and Thimble joining.
- The hero's name shows on screen but is not spoken.
- The game is at the limit of 120 files and close to 40 MB, so new sounds or pictures must be packed into existing ones.
- The simulators in `tools/balance` describe the pitch and the first preview, not this version.

## Different from the pitch

The user asked for towns, stores, items, free travel and experience like Shining Force, which overrides the pitch's "no shops, money or equipment". The pitch says there is no difficulty setting; the user asked for one on 2026-12-29. Everything under "New in 0.4.0" was asked for that day. These details were the builder's choice: the exact step, defense and use numbers; which sums each level asks in each land; what the five quest items are after the key and the hammer; food giving hearts for the next battle; more experience in later lands, so the last promotion comes before the last battle.

Earlier builder's choices still stand: three games for each player; the wizard's name; treasure chests and berries; promotions at a town shrine; the hero's name typed once, because the kit gives no way to read the Cubby profile; the floor that swaps seasons in battle 11 was dropped; music stops while the narrator speaks.

`PITCH.md` has not been changed.

## Where the art, music and voices came from

Pictures: OpenAI image generation through ChatGPT; prompts are in `art/recipes/`. Music and the synthetic narrator: OpenAI sound generation through ChatGPT; see `audio/source/README.md`. No outside art or recordings. Use is under the applicable OpenAI terms.
