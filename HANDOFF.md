# Season Quest · 0.7.0

**Status:** update from 0.5.0 (published 2026-12-29). 0.6.0 (the five fixes) was never published on its own, and 0.7.0 adds playing with a friend. Published 2026-12-29. Not tested on a real Cubby, or between two of them.

## Run it

In this folder, run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html

Arrows move, Z is A, X is B, Enter pauses. Add a word to the address to jump ahead (this replaces the browser's save): `#start`, a battle word (`#meadow #brook #hollow #quarry #shore #woods #ridge #harvest #lake #blizzard #stair #tower`) or `#done`. `?reset` starts fresh.

## New in 0.7.0: two players, each on their own Cubby

- **Pairing.** A high-five button beside the name on the saved-games page opens Friends. One player shows a six-digit ticket, the other types it. Saved friends can then be invited without a number. The button only appears where Cubby offers its Friends service, so not on a plain web page.
- **The map.** Each player plays their own saved game. When both are in the same land, each sees the other's hero walk, with a blue or orange ring and badge. Otherwise a small picture in the corner shows where the friend is.
- **Joining a battle.** When one player's battle starts, the other gets a page saying JOIN THE BATTLE WITH YOUR FRIEND, with yes and no. After a no, facing the friend on the map and pressing A asks again.
- **Taking turns.** Control passes to the other player at every friend's turn. The badge at the top shows blue or orange with a pressing hand (your turn) or an hourglass (your friend's), the corners change color, and a banner says YOUR TURN or FRIEND. The one waiting sees every move the other makes.
- **Nobody is stuck.** After 30 quiet seconds, or if the line drops, the owner of the battle can press A and take the turn. The visitor can leave with B. If the line ends, the owner fights on alone and the visitor is back on their own road.
- **Rewards.** The owner wins the battle as usual. The visitor gets the coins and experience for their own team, but no story progress. Their save is not touched until then.

How it works: both Cubbies run the same battle rules, and only button presses are sent, with a check number. If the two ever differ, the owner's battle is sent again. The code is in `src/game.js` under "two players together", with the message format at the end of `src/save.js`. Both must have the same version to share battles.

## New in 0.6.0

- **The dwarf keeps up.** Thimble walks 3 squares instead of 2, starts in front, crosses slow ground more easily, and his axe leap reaches a monster up to 3 squares away, twice a battle. Moss also walks 3.
- **Monsters last longer and hit back more.** They are sized to the team that meets them, wake from further away, and many in the later lands walk further or hit harder. About one in three still goes in a single hit.
- **The phoenix is the fastest friend** (6 squares) and flies over everything: trees, water, thorns, boulders and walls. He can stop there too.
- **The phoenix attacks with tornadoes,** whipped up by his wings: wind at first, then fire or ice after one promotion, then rocks or a rainbow thunderstorm after the next. Fire and rocks catch the monsters next to the target, the storm up to two others nearby.
- **Nothing flickers while somebody walks.** The turn order and the friend's card used to jump between corners; they now stay still, and the walking pictures line up.
- **Nobody is cut off** on the results, level-up, shrine and bag pages.

## Checked

| Check | Result |
|---|---|
| `node --test` | All pass, none skipped. The longest files were run test by test at once instead of through one `node --test` |
| Two players, over a pretend line | 13 tests in `tests/duo.test.js`: pairing, seeing each other walk, joining, strict turns, both rewards, saying no, leaving, a quiet friend, a dropped line, disagreement, rubbish messages, different versions |
| Two players, over Cubby's own connection code | One whole battle with the real pairing, encryption and message code from `cubby-arcade` and its pretend relay: notice about 1 second after the battle starts, joined within 1 second, both finished |
| Shared battles by two scripted players | 724, with random presses, delays up to 1.5 seconds and dropped lines: none stuck, no lasting disagreement, never two in charge |
| Single battles (0.6.0; the battle rules have not changed since) | 3,879, story and wayside, three levels, careful and careless players: every one finished, one nap |
| Easy, medium and hard (0.6.0) | Whole story finished at each by a careful player: about 250 to 260 hits, up from 181 to 200, and no naps |
| Every button at 336 moments | 335 moments this time: each button shows something or says no |
| Random mashing (0.6.0) between stretches of play | 32 of 32 finished, on easy |
| Old saves (0.6.0; 83 loaded again in 0.7.0) | 602 saves written by the real 0.5.0, most of them in the middle of a battle, load just as 0.5.0 loads them. 441 from 0.4.0 and 138 from 0.3.0 load too |
| Speed | Measured for 0.5.0: on a Mac, laying out a battle takes under 6 ms and a frame well under 1 ms. The frame rate on a real page was not measured for this version |
| Screens | Looked at the results page for all 8 friends in all 5 outfits, the shrine, and all six phoenix attacks from start to finish. In 226 walks the corner pictures never moved; 0.5.0 moved them 321 times in 246 |
| Cover and trailer | Cover unchanged from 0.4.0. Trailer re-recorded from 0.7.0 with a shared battle: 720 x 480, 40 seconds |
| Size | 120 installed files (the limit), 37 MB of 40 |

## Only covered by automated tests

Idle play, pausing, quitting, damaged saves, and the nap when the whole team is dizzy. Lands two to five were played through by the scripted player outside the browser.

## Not checked

- Two real Cubbies, two real children, or a real internet connection between them. Expect a second or so before a friend's move appears.
- Real Cubby screen, buttons, speaker, speed and memory. The two map pictures (1872 x 2832 and 1872 x 3792) and the sprite sheet take about 60 MB decoded, more than in 0.3.0, so watch memory and start-up time.
- A real child, or any person playing it through in real time. Difficulty and pacing come from scripted players only.
- Sound was measured for loudness and length, not listened to by the builder.

## Known issues

- The notice is a picture with words, not spoken: the sound service declined to record the line. It works without reading, but it is the only words on a page a child needs to act on.
- Friends cannot be removed from inside this game. At 16 saved friends no more can be added here.
- While connected, sailing to a new land uses a story page instead of the big title-screen crossing, because the title screen closes the connection. Finishing the whole game, or leaving to the title, ends the visit.
- Jumping in with a word in the address can log a few drawing errors before the pictures have loaded. 0.4.0 does the same. Players start from the title, where it does not happen.
- The narrator does not read sums aloud on medium and hard: there is no room for more voice files.
- On medium and hard the swords number is the friend's own small number on the bag, results and shop pages, and the bigger one used in the sums during a battle.
- The storyteller's voice sounds a little different in three new lines: leaving the first land, needing something for the road, and Thimble at the boulder. The sound service declined to record them again.
- Two pages have music but no spoken line: the brook battle and Thimble joining.
- The hero's name shows on screen but is not spoken.
- The game is at the limit of 120 files and close to 40 MB, so new sounds or pictures must be packed into existing ones.
- The simulators in `tools/balance` describe the pitch and the first preview, not this version.

## Different from the pitch

The user asked for towns, stores, items, free travel and experience like Shining Force, which overrides the pitch's "no shops, money or equipment". The pitch says there is no difficulty setting; the user asked for one on 2026-12-29. Everything in 0.4.0 was asked for that day, and everything in 0.5.0 and 0.6.0 after it. In 0.6.0 the builder chose the exact numbers, the leap for Thimble, and the extra step for Moss. In 0.5.0 the builder chose the four kinds of terrain, the exact strengths, and that a dizzy friend gets up after three rounds without a hit. In 0.4.0 these details were the builder's choice: the exact step, defense and use numbers; which sums each level asks in each land; what the five quest items are after the key and the hammer; food giving hearts for the next battle; more experience in later lands, so the last promotion comes before the last battle.

Earlier builder's choices still stand: three games for each player; the wizard's name; treasure chests and berries; promotions at a town shrine; the hero's name typed once, because the kit gives no way to read the Cubby profile; the floor that swaps seasons in battle 11 was dropped; music stops while the narrator speaks.

Playing together was asked for on 2026-12-29 and is not in the pitch. The builder chose: each player keeps their own game and story; turns alternate friend by friend; the visitor's rewards; the 30-second takeover; blue and orange; no names are sent between Cubbies.

`PITCH.md` has not been changed.

## Where the art, music and voices came from

Pictures: OpenAI image generation through ChatGPT; prompts are in `art/recipes/`. Music and the synthetic narrator: OpenAI sound generation through ChatGPT; see `audio/source/README.md`. No outside art or recordings. Use is under the applicable OpenAI terms.
