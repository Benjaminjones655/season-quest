# Season Quest · Design brief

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
- **Chapters:** finishing a land returns to the title. A continues.
- **Saves:** format 3. Each Cubby player has three games. After the title, the list shows each game's town, level and coins: A opens one, the plus starts a new one, Down then A throws one away after a second screen where the hand starts on keeping it. Formats 1 and 2 are carried over.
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
- Roll each badge once. Show all power beside the crossed swords. Hit for the answer, at least one. Make all answer positions equally likely. Always show dots in spring, for new signs and on retries. Never hint at a solution.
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

## 12. Name

Working title and store title **Season Quest**. Permanent id `season-quest`. Version 0.1.0, save format 1.
