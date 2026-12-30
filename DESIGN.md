# Season Quest · Design brief

## Version 0.6.0: a fairer fight, a flying phoenix

- **Hearts:** a monster takes the hit of a typical friend in this team times `TOUGH` for the land (1, 1.2, 1.4, 1.5, 1.6). Every third one is `SMALL` (0.62) and often goes in one. Monsters wake at `ALERT` squares (6 to 9).
- **Slow friends first:** the fewer steps, the nearer the front at the start. Thimble's leap lands him beside the monster.
- **Soar:** the phoenix pays 1 for every square and nothing blocks him but another figure.
- **Tornadoes:** `twists` in `src/content.js`: gust, then blaze or frost, then rocks or storm. The newest comes first in the list and an older one stays with it. They share his uses with the reviving feather.
- **Still corners:** during a walk the corner pictures are placed for where the walk ends.

## Version 0.5.0: battles that differ, and stronger fighters

Asked for by the user on 2026-12-29: battles were repetitive. Where this differs from anything below, this is right.

- **No two battles are laid out alike.** When a battle starts, `src/battle.js` draws up a plan: which part of a painting is used, which side the friends start on, what stands on the field, and where the monsters are. The plan is saved with the battle (`b.site`), so switching off changes nothing. The first battle of the game varies least.
- **Things on the field,** four kinds, each drawn for all five lands. *Tall* (tree, palm, pine, pillar) and *wide* (log, sandstone, ice, wall) block the way. A *pool* can only be crossed by Ember, who flies. *Thorns* (urchins, ice shards, cogs) can be stepped through but nobody can stop there. Nothing ever closes off part of the field, and there is always a way round without thorns, which is the way friends and monsters take when they walk by themselves.
- **Wayside fights** use a part of any painting of that land, with 2 to 5 monsters drawn at random. **Story battles** keep their own painting and their boss, seen from either side, with up to two more monsters than before or one fewer. With more monsters each is a little weaker, so a battle stays about as long.
- **Monsters** stand in one of four ways: in packs, in a line, at the two edges, or scattered; never within five squares of a friend at the start.
- **Fighters hit harder.** Thimble's hits are times 1.4, Rowan's 1.3, Bristle's 1.2, specials too. The swords number on every page includes it.
- **Magic and ranged friends only bop up close.** Posy, Ember, Linnet and Crank do about 0.6 of their power to a monster on the next square, and full power from farther off. Their card shows the lower number while such a monster is chosen. Spells are not lowered. Their attacks look for a target farther off first, and beside a monster the menu offers their special first.
- **After three rounds without a hit** a dizzy friend gets up with half their hearts, in case they lie in the only way through.
- **Saves:** format 5. A battle saved by 0.4.0 goes on as it was, on its plain map.

## Version 0.4.0: what replaces both parts below

Asked for by the user on 2026-12-29.

- **Steps are a stat.** Thimble and Moss 2, Rowan, Posy, Bristle and Crank 3, Ember 4, Linnet 5.
- **Four signs, the same everywhere:** a heart for hearts, a boot for steps, crossed swords for power, a shield for defense. Defense takes its number off a bonk, never below 1.
- **Specials are limited in each battle.** Stars under the button show how many are left. Thimble, Bristle and Crank 1, Rowan, Ember, Linnet and Moss 2, Posy 3. Promotions add more.
- **Posy** hits next to her with her wand, and has three ranged spells that share her uses: dart, starburst, and comet, which comes at level 10 with one more use.
- **Each special has its own scene:** Thimble leaps and quakes the ground, Bristle tunnels, Posy casts, Linnet's arrows rain down, Rowan calls lightning, Crank's cannon booms.
- **The bag** opens with B while travelling. Apples and cakes give extra hearts for the next battle, candy extra power, boots and the ring are worn, a berry adds a heart for good.
- **One thing blocks the road in each land,** and one group of monsters carries what opens it: a key for the gate, a hammer for the boulder (Thimble tries first, and is too strong for it), planks for the bridge, a lantern, a cog.
- **Lands** are 48 by 32 squares.
- **Three number levels,** picked after the hero's name and again for each new game: a sprout, an apple tree or an oak, each beside two sums of its kind. The game keeps its level. Story, maps, friends, shops and the length of a battle are the same; the numbers in the sums are not. They live in `LEVELS` in `src/content.js`.

| Land | Easy | Medium, grades 1 to 2 | Hard, grades 3 to 4 |
|---|---|---|---|
| Spring | add 1 to 3 | add within 25 | add two figures |
| Summer | take away 1 to 5 | take away within 25 | take away two figures |
| Fall | take away to 9 from the teens | add and take away within 100 | add and take away three figures |
| Winter | times 2 and 3 | times 3 to 5 | times tables to 9, and times then share out |
| Tower | times, then take away | times 3 to 5, then take away | two figures times one, then take away or share out |

- Above easy, a swing also rolls a little luck, so the same friend does not ask the same sum all day. Wrong answers are the usual slips: a ten forgotten, one row too many. Every sum shows its counting picture at once: single blocks in fives and tens, then plates marked 10 and 100, or three easy rows of the table. The narrator reads sums aloud only on easy.
- **The end of a land** frees one sprite, shows all four globes and how the freed one helps, then the boat sails to the next land. The title is not shown. The kit sees the crossing as its title, which is how it closes a chapter; `src/draw.js` paints the voyage there.
- **Saves:** format 4. Formats 1 to 3 are carried over.

## Version 0.2.0: what replaces the brief below

On 2026-12-28 the user asked for the game to be almost exactly like Shining Force, with story, travel, towns, stores, items, and experience for each character. Where this section and the older brief differ, this section is right. The numbers live in `src/content.js`.

- **Loop:** walk a land, bump into roaming monsters or the flagged story battle, earn coins and experience, shop in town, promote at the shrine, move on. Story battles block the road in order.
- **Travel:** D-pad walks one square at a time, held to keep going. A talks or opens. B shows the team. After a wait a hint points the way.
- **Battle turn:** move the cursor inside the blue squares, A walks. Then a four-way menu: up attack, left special, right items, down rest (or walk closer). Choosing attack or a special lights every square it can hit in dark gray, even when nobody is there; the menu sits to one side. Confirming then asks which enemy in reach to hit: D-pad changes the target, A confirms, B goes back.
- **Damage:** power, plus a soft spot, minus a shield, times the cracks. The answer is the hit. Two tries.
- **Experience:** hits, pops, helping and wins. 100 points a level, 20 levels, two promotions. Anyone behind Rowan learns faster. Hearts rise by 1 every second level and power by 1 at level 10.
- **After a battle:** one page for each friend with the bar filling, the experience from the whole battle and any stats that rose. The bag below shows coins and items. Pages turn by themselves, A hurries, Left and Right browse, B skips. Story battles always give one item, roaming battles about one time in three.
- **Shops:** weapons add 1 power each, four steps, one new step per land. Items: apple, cake, bell, candy, boots, ring.
- **Mercy:** if everyone is dizzy they nap, wake with full hearts, monsters keep their damage, bonks shrink to 1 and tries are unlimited.
- **Saves:** Each Cubby player has three games. After the title, the list shows each game's town, level and coins: A opens one, the plus starts a new one, Down then A throws one away after a second screen where the hand starts on keeping it.
- **The hero's name:** asked once for each player, with letter tiles, and used in all their games. The quill on the list changes it. An empty name is ROWAN. The kit gives a game no way to read the name on the Cubby profile, and its tests forbid reaching into the page for it.
- **Alder,** a very old wizard, comes to the gray harbor and asks the hero and Posy to help save the Season Sprites. He tells the whole story, so the narrator's voice is his.

---

The brief for the 0.1.0 preview follows.

## 1. Pitch card

Morwick has trapped the four season sprites in snow globes. Rowan and Posy row from their grey harbour to Season Isle to free them. In First Meadow, Rowan can pop two sleepy Mudlumps by adding the numbers beside his crossed swords and a monster’s flower shield.

Shining Force supplies three ideas. Move a growing party on terrain with different costs, switch to a big side view for each attack, and choose promotions at level 20. Leave out reading, equipment, shopping, money, items, large army selection and permanent losses. A child can play alone by counting the dots. The sum is the hit.

## 2. Art target

Bright classic, approved A. Use [the map](art/style/mocks/map-a.png) and [the close-up](art/style/mocks/fight-a.png) as style references only. Aim for chunky Sega Genesis pixel clusters, deep coloured outlines, saturated storybook landscapes and friendly silhouettes. Rowan has copper hair, a green tunic, blue cape and wooden sword. Posy has dark curls, round glasses, a floppy purple hat and star wand. Use original designs throughout.

## 3. Camera and sizes

360 × 240 landscape. The safe middle spans x 20 through 339. Painted scenery extends to both edges. A raised overhead camera shows the first meadow at x 60–299. Each square is 24 × 24. Rowan fits a 24 × 32 space, just taller than a Mudlump. Both get 112 × 112 spaces seen from the side for the sum. Keep hearts above the monster. Align the operands with the fighters on a cream strip underneath and leave space below for dots and equal answer tiles. The first two maps fit, then follow the acting friend in under half a second, still during choices. Whole-map cells measure 12 × 12. Point at awake offscreen monsters. Keep the next three portraits in the far top corner.

## 4. Controls

| Input | Shining Force reference action | Season Quest |
| --- | --- | --- |
| D-pad | Move and choose commands | Move the gold destination cursor or select a target, answer or command. Hold left or right only on trails. Up and down look there. |
| A | Confirm a command | Start, turn a page, walk to a selected square, confirm, enter a glowing place, call a friend or hurry the close-up. From rest, approach automatically if needed. |
| B | Cancel | Undo a cursor step or back out. With no cursor step to undo show the whole map. Any tap returns. On trails friends hop. |
| Start | Game management | Pause with play and house signs. The kit handles resume and quit. |

Edges and unused inputs wobble. Pointer moves are silent. A fresh question ignores confirmation for half a second.

## 5. Storyboard

At 0:00 the title invites A. At 0:05 four sprites dance, Morwick catches them in globes, the harbour turns grey, Season Isle shines offshore and the friends row out. Each page waits for A. At 0:40 Posy cheers beside the meadow. Rowan stands still while the cursor moves. Select three squares to the right and press A. Repeat on the next turn. On turn three select one square to the right and confirm to walk into sword range. Read the addition below the fighters and count the two sets of dots. The answer space starts blank. Left or right previews a tile after the equals sign and A tries it. A correct number flies into the monster as Rowan jumps and slashes. Its hearts drain and petals scatter. A miss drops that choice and immediately offers another try. A second miss ends the go. The sleeping monsters never bonk here. Around 1:50 hit the other Mudlump twice. At 2:10 both friends gain ten dust and hop one stone. This build stops there. In the full story at 2:20 the first trail bush rustles and Posy joins the random battle. These times describe an example run.

## 6. Rules

- Time alone never spends a turn. Nobody loses. Save choices, turns and wins before celebrating.
- Alternate friends and monsters in order, then finish the longer side. Use orthogonal distance. Allies may pass through one another. Opponents block travel. Never share a destination.
- Measure reachable squares from the start of a turn. The cursor can roam the entire lit area for free. A commits one walk. If that ends in reach, attack in the same turn. Cancelling the question cannot reopen movement.
- Shortest routes pay entry costs. Reach ignores obstacles. Wake at distance six or on attack, or wake the nearest sleeper after two attack-free rounds. Follow the special sleepy rule in battle one.
- Roll each badge once. Show all power beside the crossed swords. Hit for the answer, at least one. Make all answer positions equally likely. Always show counting blocks for every sum (0.8.0). They come from the two numbers of the sum, never from the answers offered. Never hint at a solution.
- After two misses the turn ends. Dizzy friends rest. If all are down, nap under two seconds, restore everyone, keep damage, reduce bonks to one and allow retries until correct.
- Everyone earns dust. Double it for friends behind. Keep surplus, promotion progress and all rewards. Restore full hearts at camp.
- The approved [pitch](PITCH.md) supplies every terrain row, roster, promotion, badge range and encounter count.

```json
{
  "firstMeadow": {
    "rowan": {"square":[1,5],"power":3,"hearts":7,"steps":3,"reach":1},
    "mudlumps":[{"square":[8,2],"steps":2,"hits":1},{"square":[9,1],"steps":2,"hits":2}],
    "softSpot":[1,2,3],"entry":{"grass":1,"wood":2,"mud":2,"water":null}
  },
  "spriteHelp":[0,3,10,0,0],
  "dust":[10,15,20,20,25,25,25,30,30,35,35,40],
  "randomDust":10,"levelCosts":[10,12],"promoteAt":[20,20],"heartCap":16
}
```

## 7. Skill ladder

All battle inputs below are taps with unlimited thinking time. Start pauses everywhere. The half-second A guard applies to every new set of answers. Hold only to walk on the connecting trails.

| Battle | Buttons | Lesson and timing |
| --- | --- | --- |
| 1 First Meadow | D-pad, A, B | Adjacent sword, add 1–3 with dots, two tries |
| 2 Brook | D-pad, A, B | Posy reaches two squares across water |
| 3 Bramble Hollow | D-pad, A, B | Count mud costs, scroll, subtract one behind the boss shield |
| 4 Quarry | D-pad, A, B | Choose Chop on the ring, refill over two goes, subtract small shields |
| 5 Sunny Shore | D-pad, A, B | Fly over the lagoon and hatch Ember |
| 6 Red Woods | D-pad, A, B | Aim three squares, alternate large shields and soft spots |
| 7 Windy Ridge | D-pad, A, B | Watch wind for one round before each two-round slide, learn Heal |
| 8 Harvest Field | D-pad, A, B | Shell until the next go, subtract through nine |
| 9 Frozen Lake | D-pad, A, B | Count rows of cracks and use the cannon |
| 10 Blizzard Pass | D-pad, A, B | Approach within four squares to see the monster |
| 11 Tower Stair | D-pad, A, B | Watch shimmer for one round before swaps every two rounds, multiply then subtract |
| 12 Top of the Tower | D-pad, A, B | Two separate questions with two tries each, burst four bubbles |

Random battles use their land's math and trail controls. The ring offers attack above, special right, rest below and Rowan's second spell left. Both promotions offer two pictures. Tap A twice to choose and confirm, B to go back.

## 8. Hints

| Situation | Idle delay | Picture | Retires after |
| --- | --- | --- | --- |
| Walking | 4 s | Rocking D-pad | Three walks |
| In reach | 4 s | A | Three attack confirmations |
| Two targets | 4 s | Left and right arrows | One use |
| Answer | 4 s | Arrows and A beside tiles | Three uses |
| Battle three, first go | 6 s | B and tiny map | One use |
| First ring in battle four | 4 s | Right arrow at special | One use |

## 9. Content rule

Every encounter introduces one visible idea and remains finishable by pressing A alone. The same numbers must mean the same hit. A sword value of 3 and a shield bonus of +2 secretly reduced to four by terrain would break that promise.

## 10. Platform facts

[Canvas](kit/canvas.js) defines 3:2 at twice our resolution on the 720 × 480 Buddy. Use frame.safe for the centred 4:3 crop on older screens, with full height and real art at the sides. [Input](kit/input.js) fences held buttons between screens. [Saves](kit/save.js) keeps one versioned save per player and rolls back failed writes. [Passwords](kit/passwords.js) resolves start, each content id and done through the same loader.

## 11. Calls made

2026-12-28 — Use the title theme under the five pages. Use a single synthetic storyteller for the pages and sums. Place Posy outside the board. Keep a completed preview on the shared level-up picture with progress saved. Use the kit's test passwords for fresh playthroughs. The later trail is outside this stop.

2026-12-28 — The kit starts audio tracks at the beginning and has no chapter seek control. For this preview each page has a separate local voice and music mix so the child can turn the page at any time. Track the file budget before expanding narration.

**Approved First Meadow revision.** Characters stand still until their turn is confirmed. Show a full equation beneath them with a live preview of the selected answer. First attack on turn three on the direct route. This meadow gives Rowan three movement points. The Mudlumps start farther up the same map and approach at two points per turn. These values supersede the original pitch for this battle. Leave every later encounter unchanged until its build step.

**First Meadow art revision.** Use one continuous landscape per map view. Overlay a translucent grid only on playable ground. Plant the boots and Mudlumps on contact shadows and reserve walking poses for movement. Frame the duel over Rowan’s shoulder, with the Mudlump farther uphill. Use six original poses for guard, crouch, ascent, peak, slash and landing. Place crossed swords under Rowan and a flower shield under the Mudlump. The shield still shows its soft spot bonus. Keep the addition sign, answer choices and damage rules.

**0.7.0, two players.** Asked for on 2026-12-29: see each other on the map, a notice to join a friend's battle, and turns that pass between the players with a clear sign of who is in control. Each Cubby keeps its own game; a battle belongs to whoever found it. The rules are the same as alone and nobody can lose. Blue is whoever showed the ticket, orange whoever typed it, on both screens.

**0.8.0, clearer pictures.** Asked for on 2026-12-29 after play on a real Cubby: the archer's promotion showed a black square, the counting dots were too small and not always there, and a candy did not show on a friend's page. So: every sum has a panel of counting blocks 316 x 45, and the answers to choose from are 28 high in place of 42. Blocks stand in rows of five, two rows to a ten. Taking away crosses blocks out, opening a ten when it must. The team page shows each number with everything counted, and under it the plain number plus what each weapon, ring, boots, berry or treat adds, with its picture. A candy eaten on the road no longer makes the monsters of the next battle tougher. Every friend's page also has their name at the top, asked for the same day; nothing in the game depends on reading it.

**0.8.0, a friend joins your game.** Asked for on 2026-12-29: linking two saved games was hard when the players were in different places. Now one player's saved game is played by both: the owner is Rowan on the map, the guest is Posy, either can walk into a battle, and only the owner's game goes on. This replaces the 0.7.0 notice to join a battle, and the coins and experience a visitor took home. Mine to call: doors, shops, the bag and story pages stay with the owner, and in battle Rowan's turns are the owner's and Posy's the guest's.

## 12. Name

Working title and store title **Season Quest**. Permanent id `season-quest`. Version 0.1.0, save format 1.
