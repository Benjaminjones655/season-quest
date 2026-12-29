# Season Quest

A gentle strategy RPG for the Cubby handheld, for one young player who can't read yet, based on the Shining Force games for the Sega Genesis.

## The pitch

The wicked wizard Morwick has caught the four season sprites and locked them in snow globes. Now the seasons can't take turns. At home the sky is gray and every day is the same. So Rowan and his best friend Posy row to the Season Isle, a land no one has explored, where each region is stuck in one season forever.

They travel through endless spring, summer, fall and winter, gathering a team as they go: a gnome with an axe, a badger, a magic phoenix, an elf archer, a tortoise monk and a crazy old man in a rolling tank. In each land they win grid battles, break a snow globe and free a sprite. Then all four sprites help them climb Morwick's tower.

- **Based on:** Shining Force
- **Keep:** moving friends around a grid, land that slows them, melee and ranged attacks, big close-ups for every hit, a growing team with classes, level 20 and promotions
- **Cut:** reading, shops, money, items, equipment, 12-friend armies, losing friends
- **Skill it teaches:** adding, then taking away, then multiplying small numbers, one land at a time
- **Why the skill wins:** the sum *is* the attack. A soft spot adds to the friend's hit and a shield takes away from it, and the answer is how much the hit does. A right answer lands it; a wrong one misses

## Decisions

| Choice | Decision |
|---|---|
| Hero and friend | Rowan, a boy with a wooden sword, and Posy, a young mage |
| Villain | Morwick, a vain, fussy wizard who collects things in snow globes |
| Team | 8 friends in all. Everyone who has joined fights in story battles, so the team grows from 1 to 8. Random battles use Rowan and up to 3 others, taking turns |
| Monsters | Made of Morwick's magic. They pop into petals, sand, leaves, snow or cogs. Nobody is hurt |
| Battlefield | A grid that starts at 10 x 10 squares and grows to 22 x 16. The first two maps fit on one screen; bigger ones scroll |
| Battles | 12 story battles in 5 lands, plus 18 short random ones on the trails |
| Math | Set by each monster's soft spot or shield. It gets harder land by land: add, take away, bigger take away, multiply, then both |
| First build | Story battle 1 |
| Friend levels | 20, then a promotion, then 20 more, then a second promotion |
| Players | One |
| After a mistake | The attack misses and the child tries again at once |
| Words on screen | None, apart from the title and version number. Numbers and the signs +, − and × do appear, because they are the skill. A narrator speaks the story, and pictures must make sense with the sound off |
| Game ID | `season-quest` (permanent after release) |

## Controls

| Button | On a trail | In a battle | What the child sees and hears |
|---|---|---|---|
| Left / Right | Walk | Walk one square; change monster; change answer | The friend steps; the pointer hops |
| Up / Down | Look up or down | Walk one square | The friend steps |
| A | Rowan calls and a friend waves; enters a glowing place | Do it | The lit thing happens |
| B | Friends do a little hop | Go back one step. With nothing to undo, look at the whole map | The friend returns, or the view zooms out to show everything. Any button zooms back in |
| Start | Pause | Pause | Play sign and house sign |

Every press is a tap, except that walking on a trail continues while held. At an edge, the thing wobbles. Up and Down also wobble the answers, since they have no other use there.

## How a battle works

### Moving on the grid

1. One friend hops, and **every square they can reach lights up**. Small portraits in the top corner show who goes next.
2. Each friend has a number of **steps**. Easy ground, such as grass or a path, costs 1 step a square. Slow ground costs 2: mud, sand, leaf piles, deep snow, woods and rocky hills.
3. Rocks, walls and water block the way. So do monsters. Friends can walk past each other but not stop on the same square.
4. Some friends are good on some ground, so the lit area changes shape for each one:

| Friend | Special footing |
|---|---|
| Bristle the badger | Woods and season ground cost 1 |
| Thimble the gnome | Hills cost 1 |
| Ember the phoenix | Flies: every square costs 1, and she crosses water |
| Linnet the elf | Woods cost 1 |
| Moss the tortoise | Season ground cost 1: never fast, never slowed |
| Old Crank's tank | Season ground costs 1, but woods and hills cost 3 |

Season ground is the slow ground of each land: mud, sand, leaves or snow.

### Bigger maps

The maps grow with the team, so there is always room to spread out.

| Land | Story maps, squares | Friends in battle | Monsters |
|---|---|---|---|
| 1 | 10 x 10, 12 x 10, 12 x 12 | 1 to 3 | 2 to 4 |
| 2 | 14 x 12, 14 x 14 | 4 to 5 | 5 to 6 |
| 3 | 16 x 13, 16 x 14, 18 x 14 | 6 to 7 | 7 to 8 |
| 4 | 18 x 16, 20 x 16 | 8 | 9 |
| 5 | 20 x 16, 22 x 16 | 8 | 7 to 8 |

Random battles use smaller maps, from 10 x 10 to 14 x 12, with 2 or 3 monsters.

- **The view follows** whoever is acting. It glides there in under half a second and never moves while the child is choosing.
- **Arrows at the screen edge** point to awake monsters that are out of view.
- **Far monsters doze** until a friend comes within 6 squares, so a big map is met one small group at a time.
- **Nobody gets lost.** If two rounds pass with no attack by a friend, the nearest dozing monster wakes and comes to the team.

### Reaching a monster

- **Melee friends** (Rowan's sword, Thimble's axe, Bristle's claws, Moss's staff) must stand on a square next to the monster, not diagonally.
- **Posy's and Ember's magic** reaches 1 or 2 squares away.
- **Linnet's arrows and Old Crank's cannon** reach 1 to 3 squares away.
- Ranged attacks go over water, rocks and other characters.

After walking, A attacks. If two or more monsters are in reach, Left and Right choose one first.

### The math attack: soft spots and shields

The screen cuts to the big close-up. The friend shows their **power** as a number on a star. The monster shows its **defense** as a badge, with a number and a sign:

| Badge | Looks like | What it does to the hit |
|---|---|---|
| Soft spot, **+** | A pink, squashy patch | Adds to it |
| Shield, **−** | A gray shield | Takes away from it |
| Cracks, **×** | Glowing cracks in ice or brass | The hit lands that many times |

**The tougher the monster, the less damage it takes.** A bigger soft spot or more cracks means a weaker monster and a bigger hit. A bigger shield means a smaller one. The answer to the question is exactly how many hearts the monster loses.

| Land | Math | Example | Hearts taken |
|---|---|---|---|
| 1 Everspring | Add a soft spot | 3 + 2 | 5 |
| 2 Longsummer | Take away a small shield | 7 − 3 | 4 |
| 3 Fallwood | Take away a big shield | 15 − 6 | 9 |
| 4 Deepwinter | Multiply by the cracks | 5 × 3 | 15 |
| 5 Morwick's Tower | Multiply, then take away a shield | 5 × 3 = 15, then 15 − 4 | 11 |

Two monsters break their land's pattern on purpose. The Bramble Boar, the first boss, has a shield of 1, so the first take-away is the easiest one there is. Leafcrows in Fallwood have soft spots, as a breather between big shields.

**Why the power number changes.** The sprite freed in the last land rides along and helps. The new number is always the one on the star, so there is never a hidden sum.

| Land | Helper | Star shows |
|---|---|---|
| 1 | None yet | The friend's own power |
| 2 | Spring sprite | Own power + 3 |
| 3 | Summer sprite | Own power + 10 |
| 4 | Fall sprite, whirling the friend around so one attack hits several times | Own power |
| 5 | All four, with the fall sprite whirling | Own power |

How one question goes:

1. Three answer tiles appear. The pointer starts on the middle one. The right answer is equally likely to be in any place.
2. **Right:** the friend swings, the number flies into the monster, and its heart bar drops by that much. If the bar empties, it pops.
3. **Wrong:** the friend swings and misses with a silly stumble. That tile falls away and the same question comes straight back, now drawn with dots: two groups to add, dots to cross out, or rows to count.
4. **Wrong again:** a second miss. The friend shrugs and their go ends. They get a new chance on their next go.

**In the tower** an attack has two short questions. The first answer, such as 15, stays on the star, then the shield slides in for the second. Each question has its own second try. Two misses on either one end the go.

**Meeting a new sign.** The first question with each new sign has its dots from the start, and all of Everspring does too.

Then one monster takes its go. It walks under the same land rules and bonks a friend if it can reach. Monster bonks need no math.

**If the child presses A without walking** and nothing is in reach, the friend walks toward the nearest monster by themself, and attacks if one is now in reach. So a child who isn't ready for the grid can still play the math, and a child who only presses A can finish.

### Specials (from battle 4)

After walking, if the friend's special can do something, a small ring opens: Up is attack, Right is the special, Down is rest. Late in the game Rowan has two spells, so Left is his second. It starts on attack if a monster is in reach, otherwise on rest. A special that hits asks the usual question, about the chosen monster. Any other monsters hit lose the same number of hearts. Extra power is added to the star before the question appears. Heal, Rekindle and Shell need no question. Rowan has no special until his first promotion. After use, two little moons refill, one on each of that friend's next goes, and then it is ready again.

## The first three minutes

- **0:00** Title. A starts.
- **0:05** Five pictures: the four sprites dancing the seasons around; Morwick snapping them into snow globes; the gray harbor; the Season Isle on the horizon; Rowan and Posy rowing. A turns the page.
- **0:40** Battle 1. Posy cheers from the side. Rowan's squares light up. If nothing is pressed, a D-pad picture rocks beside him.
- **1:10** Rowan stands next to a sleepy Mudlump. An A picture appears. Close-up: its pink soft spot wobbles, and the first question has dots to count. First big hit.
- **1:50** The second Mudlump takes two hits. The Mudlumps in this battle never bonk.
- **2:10** Season dust flies to Rowan and Posy, and each hops up their first level.
- **2:20** The trail. A bush rustles, and out hops the first random battle, where Posy joins in.

## Story

Morwick's crooked tower stands on the horizon of every trail and grows larger each land, so the goal is always in sight.

| Land | Stuck in | What happens |
|---|---|---|
| 1 Everspring | Rain, mud and blossom | They land and cross the brook. Thimble, a gnome with an axe far too big for him, is chopping through brambles and joins them. The Bramble Boar guards the first globe. **Spring sprite free** |
| 2 Longsummer | Sand, cliffs and blazing sun | Bristle the badger is clawing at a rockfall that shut him out of his burrow. On the shore, a warm egg hatches in a burst of gold: Ember, a magic phoenix. The King Snapper guards the globe. **Summer sprite free** |
| 3 Fallwood | Red woods, wind and harvest | Linnet the elf knows the woods, and Moss, a tortoise monk, leaves his quiet garden to help. The Scarecrow guards the globe. **Fall sprite free, first promotion** |
| 4 Deepwinter | Ice, snow and long night | Old Crank, a cackling inventor, bursts out of a snowdrift in a tank made from a bathtub. A blizzard hides the Frost Bear. **Winter sprite free** |
| 5 Morwick's Tower | All four at once, mixed up | The floor changes season under their feet. **Second promotion, then Morwick** |

When a sprite is freed, it rides along to help, and its land changes for the first time in years: snow falls on summer sand, blossom opens in the snow. Walking back along a finished trail shows it.

**Ending.** Morwick hides behind four season bubbles. Each time his hearts run out, one freed sprite bursts one bubble. When the last one goes, his own spell bounces back and shuts him in a snow globe, tiny, furious and unhurt. The sprites dance, and home turns from spring to summer to fall to winter as the team rows in, wearing the classes the child chose. The globe goes on Rowan's shelf.

**After the ending,** the child can walk every trail, replay any story battle, and finish both promotions for everyone. Nothing resets.

## The team

The first promotion changes what a friend can do; the second improves their special. There is no wrong choice. Class names are only spoken.

| Friend | Special | First promotion: left or right | Second promotion: left or right |
|---|---|---|---|
| **Rowan**, sword fighter | None at first. **Heal** at the first promotion, **Lightning** at the second | Both learn Heal: 4 hearts to a friend within 2 squares. Dawn Knight (+1 power) or Star Ranger (+1 step) | Both learn Lightning. Storm Captain (hits three monsters within 3 squares) or Thunder King (hits one monster within 4 squares with +2 power) |
| **Posy**, mage | Starburst: hits a monster in reach and any beside it | Fire Mage (+1 power) or Wind Mage (+1 reach) | Comet Wizard (Starburst +1 power) or Moon Wizard (Starburst also gives friends beside her 2 hearts) |
| **Thimble**, gnome axeman | Chop: splits a boulder at once, or hits a touching monster with +1 power | Axe Master (+1 power) or Ironboots (+2 hearts) | Oak Lord (Chop +1 more power) or Mountain King (also hits the monster behind) |
| **Bristle**, badger | Dig: pops up beside a monster within 6 squares and scratches it | Brawler (+1 power) or Burrower (+1 step) | Thunder Badger (hits every monster where he pops up) or Shadow Badger (digs anywhere) |
| **Ember**, magic phoenix | Rekindle: wakes a dizzy friend within 3 squares with full hearts | Blaze Phoenix (+1 power) or Sky Phoenix (+1 step) | Sun Phoenix (wakes every dizzy friend within 3 squares) or Rainbow Phoenix (wakes one friend anywhere) |
| **Linnet**, elf archer | Two Arrows: hits two monsters in reach | Longbow (+1 reach) or Quickbow (+1 power) | Storm Archer (three monsters) or Moon Archer (Two Arrows +1 power) |
| **Moss**, tortoise monk | Shell: he and touching friends can't be bonked until his next go | Staff Master (+1 power) or Cloud Walker (+1 step) | Grand Sage (Shell also gives 1 heart) or Mountain Monk (Shell covers 2 squares) |
| **Old Crank**, inventor in a tank | Big Boom: hits a monster in reach and any beside it | Cannoneer (+1 power) or Iron Tub (+2 hearts) | Boom Baron (Big Boom +1 power) or Rocket Rider (Big Boom reaches 5 squares) |

The second pair is the same whichever class came first, so each friend has 5 looks and 4 possible final mixes.

**How levels look.** Each friend has a path of 20 stepping stones, with a shining crown at the end. Season dust fills the next stone. After a battle everyone hops forward together, once, however many levels they gained.

**How a promotion looks.** Right after the battle that earns it, the team sits at a campfire and the friend glows. Two big pictures of their new selves stand left and right, and the chosen one shows its new power. A brings it forward, A again makes it so, and B goes back. A child can leave it for later; dust is saved, not lost.

## Between battles

- **Trails.** One wide painted path per land, linking its story battles. Bushes rustle, and a random battle hops out when Rowan reaches one. Which bushes and which monsters are chosen by chance. How many is fixed per stretch, so the pace holds. Walking back over a finished stretch can bring one more each time.
- **Campfire.** Before each story battle, and after any battle that earns a promotion. Everyone has full hearts. The pointer starts on the glowing road sign, so A alone moves on.
- **Who fights.** Everyone fights in story battles, so there is no team to pick. In random battles Rowan goes with up to 3 others, who take turns automatically. New friends join random battles after their first story battle.

## Rules that are always true

1. Nobody can lose. There is no game over, and no timer on moves or math.
2. Nothing happens until the child acts. Monsters move only after a friend's go.
3. A right answer always hits, for exactly that many hearts. In the tower, that is the second answer.
4. The question always uses the numbers on screen, and nothing hidden.
5. Against the same friend in the same land, a tougher monster always loses fewer hearts, but every right answer takes at least 1.
6. The math never gets harder because a child is doing well, only because the team reaches a new land. Nothing hints at the right tile. All tiles look, move and sound the same until A is pressed.
7. A friend with no hearts sits down, dizzy, until the battle ends. If everyone is dizzy, the team naps for under 2 seconds. All wake where they sat down with full hearts, and monsters keep the damage they have. Until that battle ends, bonks take only 1 heart, and the child can keep trying each question until it is right.
8. Popped monsters stay popped. Dust, levels and promotions are never taken away.
9. Everyone on the team gets dust, even those resting. Friends behind Rowan's level get double.
10. New friends join at Rowan's level, up to level 15, so the child always sees their promotions.
11. The game saves after every go, battle and choice. One save per player.
12. Only the thing to act on moves or glows.
13. A hurries a close-up's animation along. It never answers a question by accident: the tiles ignore A for their first half second.

## Levels

"Goes" is the usual number of friend goes for a player who answers correctly.

| # | Place | Who joins | New thing | Math | Map | Goes |
|---|---|---|---|---|---|---|
| 1 | First Meadow | Rowan | Walk next to a monster, answer, hit | Soft spot + | 10 x 10 | 3 |
| 2 | Brook | Posy | Magic reaches across water | Soft spot + | 12 x 10 | 5 |
| 3 | Bramble Hollow | Thimble | Mud slows you. The map starts to scroll. First boss and first globe | Soft spot +; boss shield − 1 | 12 x 12 | 8 |
| 4 | Quarry | Bristle | The special: split boulders with Thimble's Chop | Small shield − | 14 x 12 | 25 |
| 5 | Sunny Shore | Ember | A friend who flies over water | Small shield − | 14 x 14 | 19 |
| 6 | Red Woods | Linnet | Arrows reach 3 squares, over the trees | Big shield −, some soft spots | 16 x 13 | 21 |
| 7 | Windy Ridge | nobody | Wind blows everyone one square. Rowan's Heal | Big shield −, some soft spots | 16 x 14 | 20 |
| 8 | Harvest Field | Moss | Shell keeps nearby friends safe | Big shield −, up to 9 | 18 x 14 | 24 |
| 9 | Frozen Lake | Old Crank | A tank that rolls through deep snow and fires 3 squares | Cracks × | 18 x 16 | 30 |
| 10 | Blizzard Pass | nobody | Monsters are only eyes until a friend is within 4 squares | Cracks × | 20 x 16 | 28 |
| 11 | Tower Stair | nobody | The floor swaps seasons, so slow squares move | Cracks ×, then shield − | 20 x 16 | 29 |
| 12 | Top of the Tower | nobody | Four bubbles, four sprites | Cracks ×, then shield − | 22 x 16 | 30 |

- **Battle 4:** two hits from anyone also break a boulder, so nobody needs the special.
- **Battle 5:** Ember can fly straight over the lagoon. Everyone else walks around it.
- **Battle 7:** after every second round, everyone slides one square: right, then left, and so on. Blown leaves show the direction for the whole round before. Anyone blocked stays put.
- **Battle 10:** eyes always show where a monster is. Its shape and number appear when a friend comes near.
- **Battle 11:** after every second round, easy squares and season squares trade places. Squares about to change shimmer for the whole round before.

## Hints

| Hint | Appears when | Shows | Stops for good when |
|---|---|---|---|
| Walk | 4 seconds with no press on a friend's go | D-pad beside the friend | The child has walked 3 times |
| Attack | A monster is in reach and 4 seconds pass | A button | Pressed there 3 times |
| Choose monster | Two in reach, 4 seconds | Left/Right arrows | Used once |
| Answer | First question, 4 seconds | Left/Right arrows and A under the row of tiles | Used 3 times |
| Whole map | Battle 3, first go, 6 seconds | B button and a tiny map | Used once |
| Special | First time the ring opens in battle 4 | Right arrow by the special | Used once |

A hint shows the button, never which monster or which answer.

## Art direction

**Overall look:** 16-bit Sega Genesis fantasy adventure, like Shining Force's grid maps and big battle close-ups, but softer, rounder and brighter. Dark colored outlines, two or three shades per color, storybook skies.

### Characters

| Character | Look |
|---|---|
| Rowan | Messy copper hair, green tunic, short blue cape, wooden sword |
| Posy | Round glasses, dark curls, a floppy purple hat too big for her, star wand |
| Bristle | Stout badger, red scarf, big paws with short round claws. A scratch is three bright swooshes |
| Thimble | Tiny gnome, tall red hat, white beard to his knees, an axe twice his size with a big rounded blade |
| Ember | Small round phoenix, gold and orange feathers, long curling tail of soft flame, trailing sparkles |
| Linnet | Tall elf, long silver-blond braid, leaf cloak, curved bow, round-tipped arrows |
| Moss | Old tortoise, saffron robe, mossy shell, walking staff |
| Old Crank | Wild white hair, colander helmet, cracked goggles, huge grin. His tank is a bathtub on treads with a stovepipe cannon that fires cabbages |
| Morwick | Tall, thin, plum robe, enormous collar, curled beard, snow globes on his belt. Vain and silly, not frightening |
| Four sprites | Small glowing children made of blossom, sunlight, leaves and snow |

**Class looks.** Keep each friend's face, main color and outline shape. First promotions add one big item (cape, helmet, bigger hat). Second promotions add gold trim and a glowing symbol that fits the class name. Old Crank's tank changes along with him.

**Poses for every look:** on the board, stand, step and dizzy; in the close-up, ready, attack and cheer. The stumble after a miss is the attack pose tipped over.

| Land | Monsters |
|---|---|
| 1 | Mudlump, a blob with a flower on top; Thornling, a round hedgehog of twigs; **Bramble Boar**, a large leafy pig |
| 2 | Snapper, a sand crab; Sunbug, a fat shining beetle that flies; **King Snapper**, a crab with a sandcastle crown |
| 3 | Gourdling, a pumpkin on legs; Leafcrow, a bird of leaves that flies; Acorn Slinger, a squirrel shape with a spoon; **Scarecrow**, floppy and patched, with a button smile |
| 4 | Nipper, an icicle imp; Snow Lobber, a snowman with a scoop; **Frost Bear**, round, blue and yawning |
| 5 | Clockling, a wind-up guard; Kite, a striped flying kite with a face; **Morwick** |

**Poses for every monster:** board stand and step; close-up ready, bonk and pop.

### Places

| Land | Easy ground | Slow ground | Colors and mood |
|---|---|---|---|
| Everspring | Short grass | Mud, woods | Fresh greens and pink blossom, soft rain |
| Longsummer | Packed path | Sand, rocky hills | Gold and turquoise, noon |
| Fallwood | Bare trail | Leaf piles, woods, hills | Red, orange and plum, late afternoon |
| Deepwinter | Cleared ice | Deep snow, hills | Blue and violet, night, bright stars |
| Tower | Stone floor | Patches of any season | Dark plum with four bright season colors |

Slow squares must look clearly deeper and lumpier than easy ones, by shape as well as color.

### Avoid

- Blood, skulls, sharp or realistic weapons, defeated bodies
- Any likeness to Shining Force characters, names, music or logos
- Busy ground that hides the grid
- Anything cruel happening to the sprites: they look bored in their globes, not hurt

### Style line for every image prompt

> 16-bit Sega Genesis fantasy adventure pixel art, rounded friendly characters, dark colored outlines, bright storybook colors, clear shapes. No text, nothing scary.

## Pictures to make

- **Full screens, 360 x 240:** title; 5 close-up backdrops; 5 campfires; promotion screen; level-up screen; pause screen
- **Battle maps:** 12 story and 5 random, built from one set of 24 x 24 ground pieces per land, with a few large landmarks each so the maps don't look repeated. The tower set has every piece in two seasons
- **Trails:** 5, each 1080 x 240, with a small overlay for each land's freed look
- **Story pictures, 360 x 240 (18):** 5 opening; 1 each for meeting Thimble, Bristle, Ember, Linnet, Moss and Old Crank; 4 sprites freed; 3 ending
- **Friends:** 8 friends x 5 looks. Board poses in a 24 x 32 space, close-up poses in 112 x 112
- **Monsters:** 16 kinds, same two sizes. Bosses may be drawn up to 48 x 48 on the board. Old Crank's tank may be 32 wide
- **Sprites:** 4, each held in a globe, dancing, and riding along beside a friend
- **Small pieces:** digits 0 to 9; signs +, − and ×; answer tile, soft-spot, shield and crack badges, power star, counting dot and crossed-out dot; heart bar; 8 special icons; attack, rest and moon icons; stepping stone, crown, dust, road sign, rustling bush, boulder, square light, pointer, eyes, leaf arrow, shimmer; D-pad and A pictures; play sign and house sign
- **Store cover, 1620 x 1080,** with the title inside the middle two thirds
- **Trailer, 720 x 480,** 25 to 40 seconds of real play, ending on the title

Pack each friend's looks into two sheets, all monsters into one sheet per land, and each chapter's narration into one sound file, to stay under 120 files.

## Music and sounds

| Name | Where | Feel | Length |
|---|---|---|---|
| Season theme | Title and ending | Warm, brave, complete tune | 60 s |
| Five trail tracks | One per land | Flute spring, guitar summer, fiddle fall, bells winter, organ tower | 60 s loops |
| Battle | All battles | Bouncy, brave, light drums | 60 s loop |
| Morwick | Battle 12 | Grand and silly | 60 s loop |

- **Effects, soft and in the music's key:** hit, miss whoosh, pop, bonk, nope, level hop, promotion, heal, splash, rustle, globe breaking. No sound on pointer moves
- **Narrator:** one warm synthetic voice, not a real person's recording. One short sentence per story picture, friend and class names, and the question read aloud, such as "three plus two". That needs numbers zero to forty and the three signs. It never reads out which tile is right until the child has chosen

## Numbers for the builder

**What was tested.** A throwaway simulation played the whole game on the new maps with the new team and four kinds of player: 120 times each for the first three and 36 times for the last. All 396 games finished and no battle got stuck. Averages per game, over 30 battles:

| Player | Friend goes | Goes ended by two misses | Naps |
|---|---|---|---|
| Always right | 356 | 0 | 0 |
| Learning: right first time 8 in 10 in land 1, falling to 4 in 10 in land 5, and a little better on the second try | 438 | 86 | 0 |
| Only presses A, never walks | 513 | 157 | 0.5 |
| Walks and answers at random | 2211 | 92 | 26 |

Everyone who only pressed A still finished, because pressing A walks a friend toward the nearest monster. Rowan reached his first promotion in battle 7's stretch and his second in battle 11's, in every game. All 8 friends had both promotions available before battle 12 in every game. The largest products were 7 × 4 in Deepwinter and 7 × 3 in the tower. Late promotions and specials can go a little higher, up to 10 × 4.

The longest battle for a player who only presses A is the last: usually 51 goes, and more than 64 in about 1 game in 20.

**What was not tested:** specials, second-promotion powers, the blizzard's hidden monsters, and real playing time. Treat those as starting points. My guess is about three hours for the whole story. A child who wanders at random needs over 2,000 goes and naps often, so watch for that in real play.

**Screen.** Canvas 360 x 240. Squares are 24 x 24, so 10 rows fit, and 13 columns fit inside the safe middle. Battle 1's map is 240 x 240, centered from x 60 to 300, with no scrolling. On bigger maps the view follows the acting friend, stops at the map's edges, and keeps them between x 68 and 292 where it can. Portraits for the next three goes sit in the top corner farthest from the acting friend. The whole-map view draws squares at 12 x 12.

**Movement and turns**

- Cost to enter a square: easy 1; slow 2, or that friend's own cost below; flying characters always 1, and they may cross water.
- Distance is squares across plus squares down. Reach ignores everything in between.
- Characters pass through their own side, never the other, and never share a square.
- Each round alternates friend, monster, friend, monster, in team order. When one side runs out, the rest take their goes.
- Monsters take the cheapest route to a square where they can bonk, and stop as far along it as their steps allow. A that is pressed without walking does the same for a friend.
- Boulders break after two hits from anyone, with no question, or one Chop. A friend who presses A without walking heads for a boulder only when no monster can be reached.
- Friends start on the squares in `friends`, in the order they joined. Counting starts at 0, top left.
- A monster dozes, and skips its goes, until a friend is within 6 squares (across plus down) or it is attacked. Then it stays awake.
- If two full rounds pass with no attack by a friend, wake the dozing monster nearest to any friend.
- After a nap by the team, each friend wakes on the free square nearest to where they sat down.
- Wind never pushes anyone into water, walls, boulders or another character.

**Math**

- When a battle starts, each monster picks its badge numbers from its ranges. If a shield would leave the weakest friend's hit below 1, lower the shield until that hit is 1.
- Star = friend's power + the land's sprite help: 0, 3, 10, 0, 0 for lands 1 to 5.
- Hearts taken = star + soft spot, or star − shield, or star × cracks, or star × cracks − shield.
- Monster hearts = hearts taken at `usual_power` (plus sprite help) x `hits`, rounded to a whole number, at least 1. Exact halves round to the even number. Bars can reach about 30, so mark every fifth heart.
- Wrong tiles are near misses: 1 or 2 away for add and take away; one group more or fewer for multiply. The tower's second question follows the take-away rule. Never repeated, never below 0.
- Morwick refills his hearts after each of his first three bubbles bursts.

**Levels.** Each battle gives season dust when it is won: 10 for a random battle, and 10, 15, 20, 20, 25, 25, 25, 30, 30, 35, 35, 40 for story battles 1 to 12. A level costs 10 dust until the first promotion and 12 after it. Extra carries over. In each set of 20 levels: +1 power and +1 heart at level 8, +1 heart at level 16. A promotion goes back to level 1 and keeps everything. Hearts stop at 16.

| Friend | Joins at battle | Power | Hearts | Steps | Reach | Own ground costs |
|---|---|---|---|---|---|---|
| Rowan | 1 | 3 | 7 | 6 | 1 | none |
| Posy | 2 | 2 | 5 | 5 | 2 | none |
| Thimble | 3 | 4 | 7 | 5 | 1 | hills 1 |
| Bristle | 4 | 3 | 6 | 6 | 1 | woods 1, season 1 |
| Ember | 5 | 3 | 5 | 7 | 2 | flies: all 1 |
| Linnet | 6 | 3 | 5 | 6 | 3 | woods 1 |
| Moss | 8 | 3 | 8 | 5 | 1 | season 1 |
| Old Crank | 9 | 4 | 9 | 5 | 3 | season 1, woods 3, hills 3 |

| Monster | Steps | Reach | Bonk | Flies | Cracks | Soft spot or shield |
|---|---|---|---|---|---|---|
| Mudlump | 4 | 1 | 1 | no | none | soft spot + 1 to 3 |
| Thornling | 5 | 1 | 1 | no | none | soft spot + 1 to 2 |
| Bramble Boar | 5 | 1 | 2 | no | none | shield − 1 |
| Snapper | 4 | 1 | 1 | no | none | shield − 2 to 4 |
| Sunbug | 6 | 1 | 1 | yes | none | shield − 1 to 2 |
| King Snapper | 4 | 1 | 2 | no | none | shield − 5 |
| Gourdling | 5 | 1 | 2 | no | none | shield − 5 to 8 |
| Leafcrow | 6 | 1 | 1 | yes | none | soft spot + 1 to 3 |
| Acorn Slinger | 4 | 2 | 1 | no | none | shield − 3 to 5 |
| Scarecrow | 5 | 1 | 3 | no | none | shield − 9 |
| Nipper | 6 | 1 | 2 | no | × 2 to 3 | none |
| Snow Lobber | 4 | 2 | 2 | no | × 3 to 4 | none |
| Frost Bear | 5 | 1 | 3 | no | × 2 | none |
| Clockling | 5 | 1 | 2 | no | × 2 to 3 | shield − 3 to 6 |
| Kite | 6 | 1 | 2 | yes | × 3 | shield − 2 to 5 |
| Morwick | 5 | 2 | 3 | no | × 2 | shield − 7 |

**Story battles.** `.` easy ground, `,` season ground, `T` woods, `^` hills, `~` water, `#` wall, `o` boulder. Monsters are column, row, kind, hits. `random_before` is how many random battles are on the trail before it. Posy joins from the first random battle.

```json
[
  {"id": 1, "name": "First Meadow", "land": 1, "random_before": 0, "usual_power": 3, "feature": "sleepy", "joins": ["Rowan"], "friends": [[1, 5]], "rows": ["..........", "...TT..T..", "..........", ".....,,...", "..........", "..........", "..........", "..T.....T.", ".....T..T.", "~~~~......"], "monsters": [[5, 5, "Mudlump", 1], [7, 4, "Mudlump", 2]]},
  {"id": 2, "name": "Brook", "land": 1, "random_before": 1, "usual_power": 3, "feature": "none", "joins": ["Posy"], "friends": [[1, 5], [1, 4]], "rows": [".....~......", "..TT.~..TT..", ".....~......", "....,~......", "............", ".....~......", ".....~,,....", "......,,....", "...T.~...TT.", ".....~......"], "monsters": [[7, 4, "Mudlump", 1.5], [8, 6, "Thornling", 1.5], [7, 2, "Mudlump", 1]]},
  {"id": 3, "name": "Bramble Hollow", "land": 1, "random_before": 1, "usual_power": 3, "feature": "none", "joins": ["Thimble"], "friends": [[1, 6], [1, 5], [2, 7]], "rows": ["...TTT......", "...TTT...TT.", "....,,,..TT.", "..T.,,,T....", "....,,,.....", "....,.......", "....,.......", "....,,,.....", "....,,,T....", "....,,,..TT.", "...TTTT..TT.", "...TTTT....."], "monsters": [[6, 4, "Thornling", 1.5], [6, 7, "Mudlump", 1.5], [8, 5, "Mudlump", 1], [10, 6, "Bramble Boar", 2.5]]},
  {"id": 4, "name": "Quarry", "land": 2, "random_before": 1, "usual_power": 4, "feature": "none", "joins": ["Bristle"], "friends": [[1, 6], [1, 5], [2, 7], [2, 4]], "rows": ["......#.......", "......#..^^^..", "..,,,.#..^^^..", "..,,,.o.......", "......#.,,,...", "......#.,,,...", "......#.,,,...", "......#.,,,...", "......o.......", "...^^.#..^^^..", "...^^.#..^^^..", "......#......."], "monsters": [[8, 3, "Snapper", 1.5], [8, 8, "Snapper", 1.5], [9, 5, "Sunbug", 1], [11, 4, "Snapper", 1], [11, 7, "Sunbug", 1]]},
  {"id": 5, "name": "Sunny Shore", "land": 2, "random_before": 2, "usual_power": 4, "feature": "none", "joins": ["Ember"], "friends": [[1, 7], [1, 6], [2, 8], [2, 5], [0, 8]], "rows": [".....^^.....~~", ".....^^.....~~", "..............", "..............", "...,,,,,,,,,..", "....~~~~~~,,..", "....~~~~~~,,..", "....~~~~~~,,..", "....~~~~~~,,..", "...,,,,,,,,,..", "..............", "..............", ".....^^.....~~", ".....^^.....~~"], "monsters": [[7, 3, "Snapper", 1.5], [7, 10, "Snapper", 1.5], [6, 6, "Sunbug", 1], [10, 3, "Snapper", 1], [10, 10, "Sunbug", 1], [12, 6, "King Snapper", 2.5]]},
  {"id": 6, "name": "Red Woods", "land": 3, "random_before": 2, "usual_power": 4, "feature": "none", "joins": ["Linnet"], "friends": [[1, 6], [1, 5], [2, 7], [2, 4], [0, 7], [0, 4]], "rows": ["....TT....TT....", "....TT,,,.TT....", "....TT,,,.TT....", "....TT..........", ".......TT.,,....", ".......TT.,,TT..", ".......TT.,,TT..", ".......TT.,,....", "....TT..........", "....TT,,,.TT....", "....TT,,,.TT....", "....TT....TT....", "....TT....TT...."], "monsters": [[6, 4, "Gourdling", 1.5], [6, 7, "Gourdling", 1.5], [9, 2, "Leafcrow", 1], [9, 9, "Acorn Slinger", 1], [13, 3, "Leafcrow", 1], [13, 8, "Gourdling", 1.5], [14, 5, "Acorn Slinger", 1.5]]},
  {"id": 7, "name": "Windy Ridge", "land": 3, "random_before": 1, "usual_power": 5, "feature": "wind", "joins": [], "friends": [[1, 7], [1, 6], [2, 8], [2, 5], [0, 8], [0, 5]], "rows": [".......##.......", ".......##.^^^...", "....^^....^^^...", "....^^..........", "....^^..........", ".......,,,..,,..", ".......,,,..,,..", ".......,,,..,,..", ".......,,,..,,..", "....^^..........", "....^^..........", "....^^....^^^...", ".......##.^^^...", ".......##......."], "monsters": [[7, 3, "Leafcrow", 1], [7, 10, "Leafcrow", 1], [8, 6, "Gourdling", 1.5], [11, 4, "Acorn Slinger", 1.5], [11, 9, "Gourdling", 1.5], [14, 5, "Gourdling", 1], [14, 8, "Acorn Slinger", 1.5]]},
  {"id": 8, "name": "Harvest Field", "land": 3, "random_before": 1, "usual_power": 5, "feature": "none", "joins": ["Moss"], "friends": [[1, 7], [1, 6], [2, 8], [2, 5], [0, 8], [0, 5], [1, 9]], "rows": ["...........T......", "....,,,#...T,,,...", "....,,,#....,,,...", "....,,,#....,,,...", "..................", "........,,,.......", "........,,,.......", "........,,,.......", "........,,,.......", "..................", "....,,,#....,,,...", "....,,,#....,,,...", "....,,,#...T,,,...", "...........T......"], "monsters": [[6, 5, "Gourdling", 1.5], [6, 8, "Gourdling", 1.5], [9, 3, "Leafcrow", 1], [9, 10, "Acorn Slinger", 1], [12, 5, "Gourdling", 1], [12, 8, "Acorn Slinger", 1.5], [15, 4, "Leafcrow", 1], [16, 7, "Scarecrow", 2.5]]},
  {"id": 9, "name": "Frozen Lake", "land": 4, "random_before": 2, "usual_power": 5, "feature": "none", "joins": ["Old Crank"], "friends": [[1, 8], [1, 7], [2, 9], [2, 6], [0, 9], [0, 6], [1, 10], [1, 5]], "rows": ["........^^........", "...,,,..^^........", "...,,,.......,,,..", "...,,,.~~~~~.,,,..", "...,,,.~~~~~.,,,..", ".......~~~~~.,,,..", ".......~~~~~......", "........,,,.......", "........,,,.......", ".......~~~~~......", ".......~~~~~.,,,..", "...,,,.~~~~~.,,,..", "...,,,.~~~~~.,,,..", "...,,,.......,,,..", "...,,,..^^........", "........^^........"], "monsters": [[7, 2, "Nipper", 1.5], [7, 13, "Nipper", 1.5], [6, 7, "Nipper", 1], [9, 8, "Nipper", 1.5], [12, 3, "Nipper", 1], [12, 12, "Nipper", 1], [12, 7, "Snow Lobber", 1.5], [15, 6, "Snow Lobber", 1], [16, 9, "Nipper", 1.5]]},
  {"id": 10, "name": "Blizzard Pass", "land": 4, "random_before": 2, "usual_power": 5, "feature": "blizzard", "joins": [], "friends": [[1, 8], [1, 7], [2, 9], [2, 6], [0, 9], [0, 6], [1, 10], [1, 5]], "rows": [".....^^^^.#.........", ".....^^^^.#.........", ".....^^^^.#.^^^.....", ".....^^^^.#.^^^.,,..", "..........#.^^^.,,..", "....,,,,........,,..", "....,,,,...,,,,.....", "....,,.....,,,,.....", "....,,.....,,,,.....", "....,,,,...,,,,.....", "....,,,,........,,..", "..........#.^^^.,,..", ".....^^^^.#.^^^.,,..", ".....^^^^.#.^^^.....", ".....^^^^.#.........", ".....^^^^.#........."], "monsters": [[7, 6, "Nipper", 1.5], [7, 9, "Nipper", 1.5], [9, 7, "Snow Lobber", 1], [12, 6, "Nipper", 1], [12, 9, "Nipper", 1], [14, 7, "Snow Lobber", 1.5], [16, 6, "Nipper", 1.5], [16, 9, "Nipper", 1], [18, 8, "Frost Bear", 2.5]]},
  {"id": 11, "name": "Tower Stair", "land": 5, "random_before": 3, "usual_power": 6, "feature": "season-swap", "joins": [], "friends": [[1, 8], [1, 7], [2, 9], [2, 6], [0, 9], [0, 6], [1, 10], [1, 5]], "rows": ["......#.....#.......", "......#.....#.......", "......#,,,..#.......", "......#,,,....,,,...", "......#,,,....,,,...", "...,,,....,,..,,,...", "...,,,....,,#.,,,...", "...,,,....,,#.......", ".......,,,,,#.......", ".......,,,,,#.,,,...", ".......,,,,,..,,,...", "......#,,,....,,,...", "......#.......,,,...", "......#.....#.......", "......#.....#.......", "......#.....#......."], "monsters": [[7, 6, "Clockling", 1], [7, 10, "Clockling", 1], [9, 3, "Kite", 1], [9, 12, "Kite", 1], [13, 4, "Clockling", 1], [13, 11, "Clockling", 1], [15, 7, "Kite", 1.5], [17, 8, "Clockling", 1.5]]},
  {"id": 12, "name": "Top of the Tower", "land": 5, "random_before": 2, "usual_power": 6, "feature": "four-bubbles", "joins": [], "friends": [[1, 8], [1, 7], [2, 9], [2, 6], [0, 9], [0, 6], [1, 10], [1, 5]], "rows": ["...........^^.........", "...........^^.........", "....,,,,.....,,,,.....", "....,,,,.##..,,,,.....", "....,,,,.##..,,,,.....", "....,,,,.....,,,,.....", "......................", "......................", "......................", "......................", "....,,,,.....,,,,.....", "....,,,,.##..,,,,.....", "....,,,,.##..,,,,.....", "....,,,,.....,,,,.....", "...........~~.........", "...........~~........."], "monsters": [[8, 6, "Clockling", 1], [8, 9, "Clockling", 1], [11, 5, "Kite", 1], [11, 10, "Kite", 1], [14, 8, "Clockling", 1], [17, 6, "Kite", 1], [19, 8, "Morwick", 1.2]]}
]
```

**Random battles.** One layout per land. Put one monster from the list, repeats allowed, on each of the `monster_squares`.

```json
[
  {"land": 1, "usual_power": 3, "friends": [[1, 5], [1, 4], [2, 6], [2, 3]], "monster_squares": [[6, 4], [7, 6]], "rows": ["..........", "....TT....", "....TT....", "..........", "..........", "..........", "....,,....", "....,,....", "..T.....T.", ".........."], "monsters": [["Mudlump", 1.5], ["Thornling", 1.5]]},
  {"land": 2, "usual_power": 4, "friends": [[1, 5], [1, 4], [2, 6], [2, 3]], "monster_squares": [[6, 4], [7, 6]], "rows": ["..........", "....^^....", "....^^....", "..........", "..........", "..........", "....,,....", "....,,....", "........~~", "........~~"], "monsters": [["Snapper", 1.5], ["Sunbug", 1]]},
  {"land": 3, "usual_power": 4, "friends": [[1, 5], [1, 4], [2, 6], [2, 3]], "monster_squares": [[7, 3], [8, 5], [7, 7]], "rows": ["............", "....TT......", "....TT......", "............", "............", ".....,,.....", ".....,,.....", ".....,,.....", ".........TT.", ".........TT."], "monsters": [["Gourdling", 1.5], ["Leafcrow", 1], ["Acorn Slinger", 1.5]]},
  {"land": 4, "usual_power": 5, "friends": [[1, 6], [1, 5], [2, 7], [2, 4]], "monster_squares": [[7, 4], [8, 6], [7, 8]], "rows": ["............", "............", "....^^......", "....^^......", "............", "............", ".....,,.....", ".....,,.....", ".....,,.....", "........~~~.", "........~~~.", "............"], "monsters": [["Nipper", 1.5], ["Snow Lobber", 1.5]]},
  {"land": 5, "usual_power": 6, "friends": [[1, 6], [1, 5], [2, 7], [2, 4]], "monster_squares": [[8, 4], [9, 6], [8, 8]], "rows": ["..............", "..............", "......#..,,...", "......#..,,...", "......#..,,...", "..............", "..............", ".....,,,......", ".....,,,.#....", ".........#....", ".........#....", ".............."], "monsters": [["Clockling", 1.5], ["Kite", 1.5]]}
]
```

## Instructions for the builder

1. Follow the `cubby-game-build` skill and start from the Cubby game starter:
   https://github.com/davidguttman/cubby-game-starter
2. Show two or three rough pictures of two moments, the grid and the math close-up, and get one style approved before writing code.
3. Build **story battle 1** first, with the title, real art and the close-up. Stop there so it can be tried.
4. Then add the rest of land 1 with its trail and random battles. Stop again.
5. Then land 2, land 3 with the first promotions, land 4, and land 5 with the second promotions. Make class art only when its land is being built.
6. Rerun a simulation with specials included before finishing lands 3, 4 and 5. If a battle usually needs more than 7 goes per friend from a player who only presses A, lower its hits.
7. Don't add or drop a feature that changes how the game plays without asking.
8. Keep real people's names and details out of the game, its files and its image prompts.

**It is done when:**

- A player who only presses A finishes the story, and one who never presses anything never loses
- For every friend and every kind of ground, the lit squares match the step costs
- On every map the view keeps the acting friend and their lit squares easy to see, and the whole-map view works
- Melee friends can only attack from the next square; ranged friends can attack from farther away
- Every question matches the numbers and signs shown, tougher monsters take less damage, and a right answer takes exactly that many hearts
- Every friend can reach level 20 twice, and all four choices for each friend work and look different
- Every battle's new thing can be understood with the sound off
- Closing the game mid-battle and reopening returns to the same go
- It works offline, under 120 files and 40 MB

## Choices made for you

- **The math follows the story for everyone.** There is no difficulty setting, so a younger child meets multiplying in land 4. The second try with dots is their help.
- **Freed sprites lend power,** which is what makes bigger numbers possible in Fallwood.
- **The tower asks two short questions per attack.**
- **A miss gives one more try straight away,** with a picture to help. A second miss ends that friend's go.
- **Monsters' bonks need no math,** so the child is never quizzed on defense.
- **Level 20 comes twice.** After the first promotion a friend starts again at level 1, as in Shining Force.
- **Both second-promotion choices are open to everyone,** whichever class came first. That is 40 looks and about 240 friend pictures, the biggest job in the game.
- **Everyone fights.** There is no team picking, so nobody is left behind and the bigger maps feel full.
- **Rowan learns Heal at his first promotion and Lightning at his second,** whichever class is picked. The choice changes how strong he is and how Lightning works.
- **Smaller squares.** They went from 32 to 24 pixels so a whole 10 x 10 map fits on one screen.
- **Moss protects instead of healing,** so he and Rowan do different jobs.
- **Old Crank's cannon fires cabbages,** to keep it silly.
- **Friends who sit out a random battle also gain levels,** so nobody has to repeat battles to catch up.
- **The names Thimble, Bristle, Ember, Linnet, Moss and Old Crank, all other names, the title and a spoken narrator.**

## Ideas for later

- A gentler setting that keeps the whole story to adding and small shields
- More animal friends, such as a heron lancer or a mole engineer
- A second journey in which Morwick's globe is stolen
