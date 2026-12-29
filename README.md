# Season Quest

A gentle strategy role-playing game for Cubby Arcade. The four season sprites are trapped in snow globes. Walk five lands, meet eight friends, shop in towns and win battles by solving sums. No reading needed, and nobody can lose.

## Play locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/index.html

| Cubby | Keyboard | Action |
|---|---|---|
| D-pad | Arrows | Walk, move the cursor, choose. In a sum, Up reads it again |
| A | Z | Confirm, talk, hurry an animation, next friend after a battle |
| B | X | Back. While travelling, see the team. In battle, undo or see the whole map. After a battle, skip ahead |
| Start | Enter | Pause |

## Development

- `src/content.js` holds friends, monsters, shops and story. `src/maps.js` holds every map and is written by `tools/worlds.py`.
- `src/battle.js` has the battle rules, `src/journey.js` travelling, `src/game.js` the screens and buttons, `src/draw.js` the pictures.
- `tools/recipes.py` writes the art recipes, `tools/cut.py` cuts sprites and `tools/pack.py` packs the maps and story pictures.
- Test with Node 24 or newer: `node --test`

See [HANDOFF.md](HANDOFF.md) for what is checked, [DESIGN.md](DESIGN.md) for the brief and [PITCH.md](PITCH.md) for the original plan.
