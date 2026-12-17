# The story file

`My Cartoons/<name>/story.json`. Run `check` often: it explains mistakes. Names of everything: `list`. A full example: `My Cartoons/Example - The Boy Who Hunted Six Men/story.json`.

```json
{
  "title": "…", "music": "tense",
  "shots": [
    {"say": "This man is about to become a millionaire.", "place": "town", "look": "dusk",
     "cast": [{"who": "sam", "at": "center", "face": ["calm", "shock@millionaire"], "does": ["hop@millionaire"]}],
     "props": [{"item": "coins", "at": "right", "on": "millionaire", "how": "drop"}],
     "camera": {"move": "push", "size": "medium"}, "enter": "whip"}
  ]
}
```

## Timing
`thing@word` happens when that word is said in this scene. Second time the word appears: `word#2`. Earlier or later: `word-0.3`. Also `start+0.5`, `end-0.4`, or a plain number = seconds into the scene. From–to: `talk@gold..river`.

## A scene ("shot")
| Field | What it takes |
|---|---|
| `say` | the spoken words. Also the captions: spell them right |
| `place` | a name from `list`, or your own (below). Left out = same place as before |
| `look` | the light: dusk, night, moon, dawn, day, fire, storm, snow, dream |
| `scenery` | extra scenery: `[{"item": "tree", "x": -600, "z": 900, "size": 1.2}]` |
| `cast` | people: `who`, `at`, `face`, `does`, `size`, `flip`, `pose` (front, turn, side), `y` |
| `props` | things: `item` (or `file` from Pictures, or `svg`), `at`, `on`, `off`, `how`, `size`, `count`, `y`, `glow`, `spin` |
| `table` | `true` puts a table in front; then props can be `at` table, table-left, table-right |
| `camera` | a move by name, or `{"move", "size", "focus", "then": [{"on": "word", "size": "close", "focus": "sam"}]}` |
| `enter` | how this scene comes in: a name, or `{"kind": "dive", "into": "sam"}` |
| `title` | `{"text": ["Kansas", "1868"], "on": "start+0.4"}` |
| `number` | `{"value": 36000, "before": "$", "from": 0, "on": "thirty", "land": "dollars", "note": "in nine weeks"}` |
| `fx` | rain, snow, embers, sparkles, dust, fog, lightning, flash, glow, fire, shake, boom (with `@word`) |
| `sound` | extra sounds: `["bell@door"]`, louder or softer: `"bell:0.4@door"` |
| `pause` | silence before this scene, in seconds |
| `seconds` | length of a scene without words |

**Positions:** center, left, right, far-left, far-right, back, back-left, back-right, behind-left, behind-right, front-left, front-right (close to the lens, dark), behind-table (also -left, -right: stands behind the table or counter, things on it stay visible), or `[x, z]` (z = deeper). Props can also be `at` a character's name: in their hand area; `"left": true` for the other side.
**Faces:** calm, shock, angry, sad. `["calm", "sad@dies"]`.
**Does:** talk, hop, cheer, shake, nod, lean, bow, run, run-left, walk, walk-left (open places only), come-left, come-right, leave-left, leave-right, fall-in, fall-down, rise, pop, appear, fade.
**Things come in by:** drop, pop, rise, grow, fly, appear. Counting: `"count": [1, 8], "countTo": "end"`.
**Camera moves:** push, pull, in, out, orbit, orbit-back, slide, slide-back, rise, drop, drift, low, high, follow. **Sizes:** wide, full, medium, close, detail. `focus`: a person, a thing, or "all".
**Scene changes:** whip, whip-back, whip-up, whip-down, dive (`into`: a person's eye, a thing, "window", scenery from the scene before), passer (`who` walks past the lens), smoke, flash, fade, slow-fade, dark. Not cut.

## The whole film
`music`: tense, adventure, warm, sad, none, or your own file name; or changing: `[{"play": "sad"}, {"shot": 5, "play": "tense"}]`. `musicLevel`: −3 softer, 3 louder. `captions`: false. `captionColor`: "#D8A503". `ending`: seconds after the last word. `sounds`: false for no effects.
Automatic sound: air on camera moves, hits on dives, steps, landings, explosions, coins, counting numbers, rain, fire, the air of the place. Add `sound` only for what is missing.

## Your own places
`"places": {"swamp": {"like": "forest", "look": "storm", "water": 500, "objects": […]}}`, then `"place": "swamp"`.
- `kind` open: `layers` (rows of scenery: `item, z, gap, size, skip`), `objects` (single things: `item, x, z, size`), `front` (close to the lens), `water` (distance), `path`, `ground`, `fog`, `hills`.
- `kind` room, town, sea: see examples in `engine/places.json`.
- `kind` picture: `{"kind": "picture", "file": "harbor.jpg"}` from the story's `Pictures/`; `"video": true` for a clip.

## Good to know
- Dive into an eye only works on an open eye: use face `shock`. The person must stand still.
- Two people: `left` and `right`. A group: one in front, others `behind-` and `back-`.
- Only people with a side view can run well (see `list`).
