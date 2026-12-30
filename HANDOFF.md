# Season Quest · 0.8.0

**Status:** update from 0.7.0 (published 2026-12-29). Not published. 0.7.0 was played on a real Cubby and led to this version; 0.8.0 has not been on one, or between two.

## Run it

In this folder, run `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://127.0.0.1:8000/index.html

Arrows move, Z is A, X is B, Enter pauses. Add a word to the address to jump ahead (this replaces the browser's save): `#start`, a battle word (`#meadow #brook #hollow #quarry #shore #woods #ridge #harvest #lake #blizzard #stair #tower`) or `#done`. `?reset` starts fresh.

## New in 0.8.0: a friend joins your game

This replaces the way 0.7.0 linked two saved games.

- **Pairing** is as before: the high-five button beside the name on the saved-games page, then a six-digit ticket, or an invitation to a saved friend. Whoever shows the ticket or sends the invitation is the owner; the other is the guest. The owner then opens a saved game, and the guest waits on a page with an hourglass until they do.
- **One game.** Both play in the owner's saved game, wherever that is. The guest's own progress does not matter, and nothing of the guest's save changes: no coins, no experience, no story.
- **On the map** the owner walks as Rowan and the guest as Posy, each freely, with a blue or orange ring. Posy is there from the start, also before she joins the team in the story. Rowan leads through doors, onto boats and into shops, and Posy comes along. A guest can open chests (into the owner's bag) and talk to people. The bag and the shops are the owner's.
- **Battles.** Either of them walking into a monster starts the battle, and both are in it at once. The owner has Rowan's turns and the guest has Posy's; the other friends' turns go back and forth. If one of the two is not in the battle or is asleep, all turns go back and forth.
- **Story, results and voyages** show on both screens, and the owner turns the pages. The guest sees an hourglass in place of the A.
- **Nobody is stuck.** After 30 quiet seconds, or if the line drops, the owner can press A and take a turn. A guest leaves with B and a yes. When the line ends the owner plays on alone, and the guest is back at their own saved games. When a dropped line returns, the whole game is sent again.

How it works: on the road the owner's game is sent across whenever it changes (up to 12 small messages), without the player's name or their other games. In a battle both Cubbies run the same rules and only button presses are sent, with a check number. The code is in `src/game.js` under "two players together", with the message format at the end of `src/save.js`. Two Cubbies on different versions part again with the no-connection picture.

## Also new in 0.8.0: clearer pictures and numbers

- The archer's first promotion showed a black square. It is now a target with an arrow, for reaching farther. The heart is bigger and the cabbage no longer sticks out of its card.
- Every sum, on every level, always shows its counting picture, in a panel of its own: single blocks in fives and tens, then plates marked 10 and 100. Taking away crosses blocks out. The answers to choose from are smaller to make room.
- The team page counts everything a friend carries or has eaten, and says where it comes from: the plain number, plus each thing with its picture. Before giving a treat, the page shows what it would add.
- Every friend's name is at the top of their page, on the team page and on the results page after a battle. The hero's page shows the name the player typed. The trailer was recorded just before this.
- A candy or cake eaten on the road shows on the page. A candy no longer makes the next battle's monsters tougher, which used to cancel part of it.

A candy adds 3, but Rowan, Thimble and Bristle hit harder up close, so their page can show 4 or so.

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
| Two players, over a pretend line | 16 tests in `tests/duo.test.js`: a guest in the owner's game wherever their own is, both walking, either starting a battle, whose turn it is, story pages, town, chests, leaving, a quiet friend, a dropped line, disagreement, rubbish messages, different versions |
| Two players, over Cubby's own connection code | One whole battle with the real pairing, encryption and message code from `cubby-arcade` and its pretend relay: the guest was in it within 1 second of the game being opened, both finished and walked on, and the guest's save was unchanged |
| Two scripted players wandering (0.8.0) | 19 long games with 91 battles, 26 of them surely started by the guest, with random presses, delays up to 1.3 seconds, and dropped lines in over half: none stuck, none left in disagreement, no guest's save touched |
| Single battles (0.6.0; the battle rules have not changed since) | 3,879, story and wayside, three levels, careful and careless players: every one finished, one nap |
| Easy, medium and hard (0.6.0) | Whole story finished at each by a careful player: about 250 to 260 hits, up from 181 to 200, and no naps |
| Every button at 336 moments | 335 moments, on the final 0.8.0: each button shows something or says no |
| Random mashing (0.6.0) between stretches of play | 32 of 32 finished, on easy |
| Old saves (0.6.0; 138 loaded again in 0.8.0) | 602 saves written by the real 0.5.0, most of them in the middle of a battle, load just as 0.5.0 loads them. 441 from 0.4.0 and 138 from 0.3.0 load too |
| Speed | Measured for 0.5.0: on a Mac, laying out a battle takes under 6 ms and a frame well under 1 ms. The frame rate on a real page was not measured for this version |
| Screens | Looked at the results page for all 8 friends in all 5 outfits, the shrine, and all six phoenix attacks from start to finish. In 226 walks the corner pictures never moved; 0.5.0 moved them 321 times in 246 |
| Cover and trailer | Cover unchanged from 0.4.0. Trailer re-recorded from 0.8.0 with a guest finding a battle: 720 x 480, 40 seconds |
| Size | 120 installed files (the limit), 37 MB of 40 |

## Only covered by automated tests

Idle play, pausing, quitting, damaged saves, and the nap when the whole team is dizzy. Lands two to five were played through by the scripted player outside the browser.

## Not checked

- Two real Cubbies, two real children, or a real internet connection between them. Expect a second or so before a friend's move appears.
- Real Cubby screen, buttons, speaker, speed and memory. The two map pictures (1872 x 2832 and 1872 x 3792) and the sprite sheet take about 60 MB decoded, more than in 0.3.0, so watch memory and start-up time.
- A real child, or any person playing it through in real time. Difficulty and pacing come from scripted players only.
- Sound was measured for loudness and length, not listened to by the builder.

## Known issues

- A guest who walks into a monster while the owner is in a shop, the bag or a talk waits until the owner is back on the road.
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

Playing together was asked for on 2026-12-29 and is not in the pitch. One shared saved game, Rowan and Posy, and either starting a battle were asked for later that day. The builder chose: who has whose turn in battle; doors, shops, the bag and story pages staying with the owner; the 30-second takeover; blue and orange; no names are sent between Cubbies.

`PITCH.md` has not been changed.

## Where the art, music and voices came from

Pictures: OpenAI image generation through ChatGPT; prompts are in `art/recipes/`. Music and the synthetic narrator: OpenAI sound generation through ChatGPT; see `audio/source/README.md`. No outside art or recordings. Use is under the applicable OpenAI terms.
