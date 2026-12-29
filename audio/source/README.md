# Season Quest audio

All music and the storyteller's synthetic voice were made with OpenAI sound generation through ChatGPT. No recordings of people, voice clones, outside songs or samples. Use is under the applicable OpenAI terms. Effects come from the kit's own instruments, in `src/sounds.js`.

**Music** (mono, 48 kHz, 60-second loops): `title`, `battle`, `boss` (last battle), `town`, and `travel-1` to `travel-5`, one for each land. All are gentle 16-bit fantasy adventure instrumentals.

**Voice** (`audio/say/`): one library voice, an old storyteller who is Alder the wizard, levelled to the same loudness with peaks at or below 0.7. Each clip starts with 0.45 seconds of quiet while the music fades. The sums (`plus1` to `plus3`, `minus1` to `minus9`, `times2`, `times3`) are joined from single words.

The clips in this folder are the dry takes from the 0.1.0 preview. They are not loaded by the game.

Two pages, the brook battle and Thimble joining, have pictures and music but no line: the sound service declined to record them.

| Clip | Line |
|---|---|
| dance | Four little sprites took turns bringing spring, summer, fall and winter. |
| globes | Then the sorcerer Morwick caught them in snow globes! |
| harbor | Back home, every day turned the same shade of gray. |
| boat | So you and Posy rowed out to set the sprites free! |
| b1 | Two sleepy Mudlumps block the path. Add up a big hit! |
| posy | Hooray! Now Posy is coming too. Let's find the village! |
| t1a | Welcome to Blossom Landing! Please, save our spring sprite! |
| t1b | The blacksmith sells mighty weapons. Bring her your coins! |
| t1c | Look for treasure chests at the ends of the paths! |
| smith | Something new and shiny will help your numbers grow! |
| grocer | Apples, cakes and magic bells! What would you like? |
| b3 | The Bramble Boar guards the first snow globe! His shield takes some of your hit away. |
| spring | Pop! The spring sprite is free. Her magic makes every friend stronger! |
| t2a | Ahoy! Silly crabs have taken over our beach! |
| t2b | Monsters drop shiny coins. Save them up for a new weapon! |
| t2c | The King Snapper hides at the end of the shore. |
| bristle | Bristle the badger was digging out his front door. He joined the team! |
| b4 | Big rocks block the quarry. Thimble can chop them! |
| ember | A warm egg cracked open. Out hopped Ember, a magic phoenix! |
| b5 | There's the King Snapper! His shield is strong, but you are stronger. |
| summer | Pop! The summer sprite is free. What sunny, powerful magic! |
| t3a | Welcome to Maple Hollow. The wind has been howling all year. |
| t3b | Friends grow stronger every time they win. |
| t3c | At level twenty, visit the shrine. Something wonderful will happen! |
| linnet | Linnet the elf knows every tree. Her arrows fly far! |
| b6 | Pumpkins and leaf birds are hiding in the red woods. |
| b7 | Hold on tight! The wind on the ridge blows everyone about. |
| moss | Moss the old tortoise left his quiet garden. His shell keeps friends safe. |
| b8 | The floppy Scarecrow guards the fall sprite. Be brave! |
| fall | Pop! The fall sprite is free. Now one attack can hit many times! |
| t4a | Come in from the cold! The night here never ends. |
| t4b | See the cracks in the ice? That's how many times you hit! |
| t4c | Count the rows of dots. That's multiplying! |
| crank | Out of the snow burst Old Crank, in a bathtub tank! |
| b9 | Slippery monsters are skating on the frozen lake. |
| b10 | The blizzard hides everything but their eyes. Come close to see them. |
| winter | Pop! The winter sprite is free. All four sprites are together again! |
| t5a | You made it to the tower! My tent has everything you need. |
| t5b | The clock guards have cracks and shields. First times, then take away! |
| t5c | Morwick isn't really mean. He just never learned to share. |
| b11 | Up the tower stair! Clockwork guards and kites are waiting. |
| b12 | You'll never have my seasons, shouted Morwick, and he hid inside four bubbles! |
| end1 | Pop, pop, pop, pop! His own spell bounced back and shut him in a snow globe. |
| end2 | The four sprites danced, and the seasons turned again. |
| end3 | And everyone sailed home, just in time for spring. The end! |
| promote | Choose a new costume! Which one do you like? |
| treasure | Oh my! You found some treasure! |
| sail1 | The spring sprite blew a warm wind into the sail, and away we went, across the sea to the sunny summer land! |
| sail2 | With spring and summer flying beside us, we sailed on, to where the leaves turn red and gold. |
| sail3 | The nights grew long and the stars came out. Ahead lay the land of winter, all in white. |
| sail4 | All four Season Sprites are free! Now there is only one place left to go: the tower of Morwick! |
| need | The way is blocked! One of the monsters is hiding just the thing we need. |
| rock | Bonk! Even Thimble's great axe bounced right off! We need something stronger. |
| wizard | That is when I came knocking. I am Alder, the oldest wizard of all. |
| ask | Brave friends, I said, will you help me save the Season Sprites? |

`sail1`, `need` and `rock` were made later than the rest and the storyteller's voice sounds a little different in them.
