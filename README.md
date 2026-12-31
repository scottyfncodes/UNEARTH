# UNEARTH

An 8-bit archaeological mystery starring **CK, the Curious Kitten**.

Dad pops out one morning — *"twenty minutes, back before you know it!"* —
and CK, batting a book off the shelf, finds a note: *"Back soon — followed a
lead out past the old ruins."* So CK follows the trail. Out through the
Meadow, into the Forgotten Temple, down the Old Well into the Sunken Crypt,
and through a crack no person could ever fit through, to the Hollow at the
bottom of it all.

It is a real adventure. It is also, on a second read of every clue, a very
funny one: the note was twenty years old, and Dad just went to the store.

**Play it: https://scottyfncodes.github.io/UNEARTH/** — best on a phone,
with sound on.

> This repository is the cat game and nothing else. An early first-person
> metal-detecting prototype once shared the name; it now lives in its own
> repository (DETECTOR) and none of its code, saves or assets remain here.

```
NOTICE → INVESTIGATE → INTERPRET → LOCATE → DIG → DISCOVER
```

## The journey

| | Where | What happens |
|---|---|---|
| Prologue | **Home** — *Twenty Minutes* | Dad walks out of the door. A vase falls (a shiny rolls out). A book falls (the note falls out). |
| | **The Meadow** | Old Shellby the tortoise, who remembers everything slightly wrong. A magpie who buried her best bottlecap and forgot which side of the stump. Molehills (always moles). Three roads. |
| | **Dad's Old Dig Site** *(optional)* | Dad's abandoned camp: a neat grid of trenches, every one empty; a dig log pointing at the one find he never came back for; junk everywhere; Mortimer the Mole, who explains the collar with contempt; and a tarp that isn't holding anything up — down into **The Old Trench**. |
| Chapter I | **The Forgotten Temple** (3 rooms) | Follow the guardian's stare to half a bronze key; squeeze behind it for the other half. A strip of slightly-wrong bricks across a corridor, a frieze of a small figure leaping them, and a loose pebble to find out for sure. Grit from a loose ceiling. Push a block into a pit for a secret lever. Lift the **Sunstone** — and run from the boulder. |
| | **The Old Well** | The way down — pitch black until CK carries the Sunstone. |
| Chapter II | **The Sunken Crypt** (5 rooms + the Last Passage) | Dark rooms lit only by CK's glow. Pip the bat teaches CK to **mew into the dark and listen**. Ceilings that trickle before they drop. **The Crumbling Span**: a bridge that holds just long enough, with gaps to hop. Pip the bat. A weighted-plate door and a floor of spikes with a heartbeat. Three pieces of the **Moon Seal**, the last one buried among the keepers' decoy moons. Dad's hat, thick with dust. **The Hush** *(optional)*: so black the Sunstone barely reaches past CK's whiskers, and a causeway of loose stones that forks over a pit. Dad turned back here. |
| Chapter III | **The Hollow** | Where Dad had to stop — and where CK doesn't. Six stone cats asleep in a ring, and one warm place left empty in the middle. |

Along the way: **17 shinies** to hoard, **5 pages of Dad's field notes**,
**9 secret nooks**, nearly twenty things CK simply *notices*, and a
Curiosity rating on the ending screen, from *Mildly Interested* to *Keeper
of the Hollow*.

## Running it

```bash
npm install
npm run dev        # http://localhost:5173 — open it on a phone on your network
npm run build      # typecheck + production build
npm run preview    # serve the build on :4173
npm test           # unit tests (engine, content)
npm run e2e        # end-to-end smoke test at a phone viewport
```

Everything is rendered on a `<canvas>` at runtime — no image or audio assets,
no engine dependency. The whole game is React + a hand-rolled 2D tile
renderer; gzipped the bundle is about 120 kB.

Rooms are zoomed to fill a phone's play area top to bottom (between nine
and eleven tiles across), and a wide window shows at least nine rows. The camera leads
a little in the direction CK is facing, and footsteps sound like the ground
they land on.

## How it plays

- **The opening is the game.** The title screen is CK's front room, drawn
  with the real tiles: the book knocked off the shelf, Dad's note fluttering
  on the floor, CK sitting by the open door (blinking, washing, flicking its
  tail), and the trail running out through the grass toward the ruins. The
  name and the words under it are drawn in a little 5×7 pixel font, and
  everything is scaled by whole screen pixels, so nothing smears. One big
  button — *Follow the trail*, or *Keep digging* when there's a save — and
  tap CK to say hello.
- **CK is a cat first.** In the game, leave CK alone and
  it sits down, washes a paw, flicks its tail or listens behind it, and
  after a while curls up and naps with a yawn and a purr; anything at all
  startles it awake. When the collar locks on to something, CK drops low and
  does the pre-pounce wiggle.
- **Move** with the d-pad (or arrows / WASD). CK steps one tile at a time;
  holding a direction trots. **Tapping a new direction turns CK on the spot
  first** — keep holding and CK sets off. Turning in place is how you sweep
  the collar around.
- **Nothing on the ground says "dig here."** Outdoors every patch of grass
  is diggable; indoors, soft earth shows wherever the paving has gone — in
  big irregular patches, nearly all of it hiding nothing. Some of what looks
  suspicious (molehills, Dad's old empty holes, a chalk X) is exactly
  nothing. Some of what is buried is junk: a bent nail, a tent peg, a
  keepers' decoy moon.
- **The collar is a direction finder.** Pings come faster the *closer* CK
  is, whichever way CK faces; the ping gets *clearer and brighter* the more
  squarely CK faces the source, and dull and muffled facing away. Walls in
  between muffle it further. When the source is the tile right in front of
  CK, it chirps twice ("Here!"). Junk rings duller and buzzier than the real
  thing — a patient listener can tell. Near a trap's mechanism it warbles low
  and CK's fur stands up.
- **The room talks too.** A statue's stare, a floor inscription, Dad's dig
  log, a bat who saw something fall, a skull missing a tooth. And CK notices
  things on its own — a little "?", "!" or "…" bubble, sometimes a line —
  most of them pure curiosity (a frog, a beetle, a draught), a few of them
  the first hint of a find. Nothing important is findable *only* by
  squinting at pixels: every real dig also has the collar.
- **Dig** (X / Shift) the tile CK is facing. It takes a moment: scoops of
  dirt fly, a hole opens, and then the ground answers — a find, junk, or
  just dirt. Stone is too hard, and CK will say so.
- **Hop** (Z / J / C) two tiles forward, clearing whatever sits between: a
  one-tile gap, low rubble or a fallen column, a trigger strip. Never a
  wall, never anything tall, never two tiles of gap. No fall damage, no
  precision — it is a cat, being a cat.
- **Paw** (Space / Enter) does whatever makes sense: talk, read, pull a
  lever, open a door, inspect a carving, knock something off a shelf, bat a
  pebble — or, for the scenery, give it a sniff.
- **The buttons say what they'd do.** There is no tutorial screen; the
  controls teach themselves. Paw reads *Talk* in front of someone, *Read* in
  front of a carving, *Nap* in one very particular place, *Open*, *Pull*, *Knock*, *Bat* or *Look* — and glows
  when there's something there CK hasn't had yet, with a small gold marker
  bobbing over it in the world. Hop steps back when there's nothing to hop.
  Dig warms up and pulses when the collar is locked on the soft ground right
  in front of CK. Every rule mirrors the real action, and a test walks every
  tile of every room to hold them together.
- **Traps have a language, and each one wants something different:**
  - *Dart strips* — a course of narrow bricks, a shade off, right across a
    corridor, with small holes in the wall. Step on one: *click* — and the
    darts come a moment later. Keep trotting and they hiss past behind you;
    stop to wonder what that was, and they don't. Or hop the strip and it
    never clicks at all. Or bat a pebble onto it first and watch.
  - *Loose ceilings* — pebbles on the floor under them. Stepping there
    starts a trickle of grit and a growing shadow. Move.
  - *The Crumbling Span* — every stone holds long enough to cross, none
    long enough to stand on.
  - *Spikes* — a floor with a heartbeat. Watch it, then go on the beat.
  - *The boulder* — you'll know.
  A hit costs a heart and sends CK back to the last safe tile; losing every
  heart just sends CK to the room's entrance. Falling from the bridge lets
  it settle back.
- **Words never cover the picture.** Talk happens down where your thumbs
  already are, with the buttons waiting underneath it; narration sits under
  the scene like a line in a picture book, and stops when CK leaves the room.
- **What CK carries matters to people.** The magpie stops asking about a
  bottlecap CK has already dug up. Dad recognises his own lost things, one by
  one, and afterwards hints at the ones still out there.
- **The ending is acted out.** Paw reads *Nap* at the Hollow. CK goes round
  once and lies down, each keeper's bead lights in turn, and then CK dreams
  the keepers' last mural: a small painted cat following a trail of shiny
  things all the way home. They are the shinies *you* found, in the order you
  found them, and the cat gets its colours back along the way (a tap wakes CK
  early). Somebody in a hat is standing in the doorway at the end of it.
- **And then he comes in.** The light the dream ends on is the light the front
  door opens on. A whistle outside (the one Dad left with), an ear, keys; the
  two of them see each other across the room, and nobody moves; then CK runs.
  It all happens without a word, in the middle of the picture, closer than the
  camera ever gets, and CK goes round once and lies down in his lap exactly as
  it did in the Hollow. Dad talks afterwards. Close the page halfway and the
  homecoming plays again.
- **The journal has a map.** Every room CK has been to, laid out the way the
  journey goes down, with shinies and secret nooks found versus total in
  each — so going back somewhere is a decision, not a guess. Rooms not yet
  reached show only as a "?" beside somewhere CK has been.
- **The score listens.** Each region has its own eight-bar piece (A, A',
  a B section, home again) with a pulse to match: a bouncy kick at home, a
  heartbeat in the crypt. As the collar closes in on something buried, high
  chord tones swell in over it; when the boulder rolls or a strip clicks, a
  running bass and snare take over. It steps back while someone talks, dips
  under a fanfare, and sounds like it's in the next room while the journal
  is open. Effects and music run through each region's room, so the crypt
  rings and the meadow doesn't. The ♪ button sets music and effects apart.
- **Everyone has a voice.** Lines type out with a run of pitched syllables:
  Shellby slow and low, the magpie chattering, Mortimer grumbling, Pip
  squeaking, and a question lifting at the end. A tap finishes a line that's
  still typing before it moves on. With reduced motion on, lines appear
  whole with a short murmur instead.
- **Finds** get held up overhead with a fanfare and a card. **Fragments
  assemble themselves** the instant CK carries the whole set.
- **Mew** (Paw, in the dark, at nothing) once Pip has shown how. A ring of
  sound goes out from CK and the room answers as it passes: wall edges and
  pit rims in pale blue, loose stones as broken outlines, exits and
  cat-gaps as open arches, and trap mechanisms (strips, loose ceilings,
  spike floors) as a red X. Buried things stay silent: that's the
  collar's job. Crumbled stones grind back into place once every loose
  one has dropped and CK is standing on solid ground, so a far ledge is
  never a dead end.
- **Puzzles** use pushable blocks: into a pit to make a bridge, or onto
  weighted plates to open a door. Loose blocks reset when CK leaves a room,
  so no puzzle can be softlocked; solved doors stay open.

## Architecture

```
src/
  game/            pure, framework-free engine logic — unit-testable without a browser
    types.ts             GameMap, Entity, GameState, Action, GameEvent
    mapBuilder.ts        turns ASCII terrain rows + an optional ASCII props layer into a GameMap
    world.ts              read-only queries: what's at a tile, is it blocked, is a door open
    movement.ts           stepping, turning on the spot and hopping, sharing one arrival rule
                          (items, nooks, curios, trigger strips, crumbling stone, exits)
    dig.ts                 dig the soft tile ahead: a find, junk, dirt, or somebody's old hole
    collar.ts              the directional collar: proximity, aim, walls, lock-on, junk vs. treasure
    affordance.ts          what each button would do right now — Paw's verb, whether Hop goes
                           anywhere, whether Dig is "hot" — without doing it
    hazards.ts             time: delayed strikes, crumbling floors, spike rhythms, rolling boulders
    interact.ts            the one contextual action: talk, unlock, pull, read, inspect
    artifacts.ts            fragment → artifact assembly recipes
    inventory.ts            small state helpers: add item, add clue, set flag
    engine.ts               reduce(state, action) -> { state, events } — the single dispatch point
    save.ts                  minimal localStorage save/load
  content/          pure data — maps, items, clues, recipes
    maps.ts               all eleven screens, as ASCII rows + entities
    items.ts               fragments, artifacts, relics, treats and the 12 shinies
    clues.ts                Dad's field-note pages and everything CK noticed
    recipes.ts              the bronze key and the Moon Seal
    progress.ts             shinies/pages/secrets/relics → a curiosity %
    worldMap.ts             the journal map's layout, room links and per-room found/total counts
    initialState.ts         fresh save + engine context wiring
  render/           canvas 2D presentation — no game logic
    pixel.ts              a tiny pixel-art toolkit: 16×16 sprites baked once
    ck.ts                  CK's frames — walking, sitting, washing, tail flicks, napping —
                           plus `idleMood()`, and Dad, the tortoise, the bat, the magpie
    sprites.ts             every item and prop
    tiles.ts               per-region terrain with auto-tiled walls, frayed earth, trigger
                           bricks, floor scatter and flat dressing, baked per room
    dressing.ts            ~45 pieces of set dressing: pottery, rubble, roots, old tools…
    fx.ts                  particles, shake, flashes, darts, rocks, ambient life, the room-entry
                           iris, area banners, squash-and-stretch, hit-stop and trot dust
    surround.ts            the region carrying on past a room's edge — canopy, bedrock — so a
                           tall phone never shows black bars around the play area
    atmosphere.ts          light for lit rooms (cloud shadows, temple shafts, window light,
                           the one beam in the Hollow) and a region-tinted vignette
    stage.ts               stage directions: Dad walking to the door, CK circling before a nap.
                           For the eye only, so a reload halfway through loses nothing
    reunion.ts             CK sees Dad again: the whole scene as one function of time, with
                           its camera, so it can be re-timed and tested in one place
    dream.ts               the last mural come to life, laid out from the shinies CK found
    echo.ts                the mew's answer: which tiles ring back, and the ring drawn over the dark
    draw.ts                camera, depth sorting, darkness and the Sunstone's light, and the
                           marker over whatever Paw would touch
  app/controls.ts   turn-then-walk, the timed dig and the hop — shared by touch and keyboard
  app/              React shell: canvas, HUD, controls, dialogue, find/note
                    cards, chapter titles, journal, title and ending screens;
                    TitleScene.tsx is CK's front room and the trail on the title;
                    PixelText.tsx draws words in render/pixelFont.ts's 5×7 font
  engine/audio.ts     the mixer: synthesised SFX, the collar's pings, each region's room
                      reverb, the layered score and the volume settings
  engine/score.ts     pure: each region's eight-bar piece, split into the layers the
                      mixer brings in and out, and how much each room rings
  engine/voices.ts    pure: a voice for everyone CK meets, letter to syllable
  core/
    game.ts               the live Store<GameState> + dispatch()
    store.ts                tiny framework-agnostic observable
    debug.ts                 opt-in read-only introspection (?debug=1)
```

Two rules hold the shape:

1. **`src/game/*` never touches the DOM or React.** Every mechanic — movement,
   digging, the collar, puzzles, traps, assembly — is a pure function over
   plain data, which is why it's exhaustively unit-tested without a browser.
2. **Maps are terrain + dressing + entities, not one big blob.** Terrain
   (walls, floors, earth, pits, trigger bricks, crumbling stone) is an
   immutable grid; dressing is inert scenery; anything that changes at
   runtime — a dug patch, a pushed block, a kicked pebble, a crumbled stone,
   an opened door, a story flag — lives in per-map runtime state, layered on
   top by `world.ts`.
3. **Time is an action.** The canvas sends a `tick` with the game clock,
   which only runs while nothing modal is on screen. A tick with nothing in
   flight returns the very same state, so idle rooms cost nothing.

### Adding content

A new room is a `buildMap()` call in `content/maps.ts`: an ASCII grid for
terrain, an optional ASCII `props` grid for set dressing (legend in
`game/mapBuilder.ts`), buried finds and junk, plus a list of entities
(npc/item/door/switch/block/trap/roller/curio/clueNote/decoration)
positioned by tile coordinate. `mapBuilder.ts` throws immediately
on a bad legend character or a mismatched row length. A new fragment set is
entries in `content/items.ts` plus a recipe in `content/recipes.ts`; assembly
happens automatically the instant the inventory satisfies it. A new clue is an
entry in `content/clues.ts`, referenced by a `clueNote` or `decoration`
entity's `clueId`. `tests/unit/content/maps.test.ts` checks that every
exit points somewhere real, every map is reachable from home, every entity is
in bounds, every referenced item/clue id actually exists, every buried find
sits on soft ground with decoys and plenty of empty earth around it, every
trigger brick belongs to a trap, and every boulder rolls a connected path —
so a typo in content fails a test, not a player's game.

## Save data

Flags, inventory, clues, per-room state, position and hearts are saved to
`localStorage` under `unearth.save.v2` after every action that produces an
event (an older `v1` key from before CK's journey is ignored, and retired
fields in older v2 saves are dropped on load). Play time
is tracked separately so the ending can compare it with Dad's twenty
minutes. A corrupt or missing save falls back to a fresh game; if storage is
unavailable the game just runs without persistence.

## Debug hook

Load any build with `?debug=1` to get `window.__unearth`, exposing live game
state and a `dispatch()` for driving actions directly — used by the
end-to-end tests.

## Testing

- `npm test` — the engine (movement, turning, hopping, cat-gaps, digging
  and junk, the directional collar, delayed dart strips, pebbles, falling
  stones, crumbling floors, spike rhythms, the boulder, curios,
  assembly, dialogue, doors, levers, blocks and pits, traps, knock-overs,
  secrets, treats, item-gated exits, weighted-plate doors and block resets,
  save/load), content validation (every exit, entity, item, clue and door
  resolves; every map is reachable), and **a full playthrough**: a
  pathfinder drives genuine move actions through the real maps from the
  prologue to the credits, collecting all 17 shinies and all 5 pages without
  ever being hit: it hops the dart strips, steps on and straight off one
  to reach a nook, ducks into an alcove while the boulder passes, trots
  across the Crumbling Span, and waits for the spikes to drop. Break a wall,
  an exit or a trap's timing and it fails.
- `npm run e2e` — at a phone viewport with the real on-screen buttons: the
  title screen, d-pad (including turn-before-walk), Dig and Hop, the journal, the whole prologue (Dad's goodbye, the
  vase's find card, the old note, out the door into the Meadow), and the
  ending from a finished save, and the nap: the
  Hollow, the dream, and the reunion, start to finish.
