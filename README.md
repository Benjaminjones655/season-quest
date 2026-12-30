# Season Quest

A gentle strategy role-playing game for Cubby Arcade. The four season sprites are trapped in snow globes. Walk and sail through five lands, meet eight friends, shop in towns, open the way with things you find, and win battles by solving sums, with small, bigger or big numbers. No reading needed, and nobody can lose.

## Play locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/index.html

| Cubby | Keyboard | Action |
|---|---|---|
| D-pad | Arrows | Walk, move the cursor, choose. In a sum on easy, Up reads it again |
| A | Z | Confirm, talk, hurry an animation, next friend after a battle |
| B | X | Back. While travelling, open the bag and see the team. In battle, undo or see the whole map. After a battle, skip ahead |
| Start | Enter | Pause |

## Play with a friend

On two Cubbies: on the saved-games page press Up, then Right, then A on the two hands. One player picks the raised ticket and reads out the six numbers; the other picks the ticket with the pencil and types them. Whoever showed the ticket opens one of their games, and the other joins it: one walks as Rowan, the other as Posy. Either can walk into a battle, and both fight it. Only the game of whoever showed the ticket goes on.

## Development

- `src/content.js` holds friends, monsters, shops, quest items and story. `src/art.js` lists the pictures and holds every map; `tools/pack.py` and `tools/worlds.py` write their parts of it.
- `src/battle.js` has the battle rules, `src/save.js` saves and travelling, `src/game.js` the screens and buttons, `src/draw.js` the pictures.
- `tools/recipes.py` writes the art recipes, `tools/cut.py` cuts sprites and `tools/pack.py` packs the maps and story pictures.
- Test with Node 24 or newer: `node --test`

See [HANDOFF.md](HANDOFF.md) for what is checked, [DESIGN.md](DESIGN.md) for the brief and [PITCH.md](PITCH.md) for the original plan.
