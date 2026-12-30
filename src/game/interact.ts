/**
 * The single context-sensitive action button: talk, unlock, pull, read, or
 * inspect, depending on what CK is facing. One button reads as "paws" —
 * exactly the vocabulary a cat has for the world.
 */
import type { DecorationEntity, DoorEntity, Entity, GameEvent, GameMap, GameState, MapRegistry, NpcEntity, SwitchEntity, Vec2 } from './types';
import { emptyMapState, step } from './types';
import { addClue, addItem, setFlag } from './inventory';
import { dressingAt, entitiesAt, isDoorOpen, mapStateOf, resolvedTerrainAt } from './world';
import { armTrapsAt, enterMap } from './movement';

/** What this NPC has to say right now: the first set of lines that applies, minus anything about things CK doesn't have. */
export function pickLines(npc: NpcEntity, state: GameState): string[] {
  const has = (id: string) => state.inventory.includes(id);
  const set = npc.flagLines?.find((c) => (!c.flag || state.flags[c.flag]) && (!c.item || has(c.item)));
  return (set?.lines ?? npc.lines).flatMap((line) => {
    if (typeof line === 'string') return [line];
    return (!line.has || has(line.has)) && (!line.lacks || !has(line.lacks)) ? [line.text] : [];
  });
}

function startDialogue(state: GameState, npc: NpcEntity): { state: GameState; events: GameEvent[] } {
  const lines = pickLines(npc, state);
  return {
    state: { ...state, dialogue: { npcId: npc.id, lines, index: 0 } },
    events: [{ type: 'talk-start' }],
  };
}

export function advanceDialogue(maps: MapRegistry, state: GameState): { state: GameState; events: GameEvent[] } {
  const dialogue = state.dialogue;
  if (!dialogue) return { state, events: [] };

  if (dialogue.index + 1 < dialogue.lines.length) {
    return { state: { ...state, dialogue: { ...dialogue, index: dialogue.index + 1 } }, events: [] };
  }

  let next: GameState = { ...state, dialogue: null };
  const map = maps[state.mapId]!;
  const npc = map.entities.find((e): e is NpcEntity => e.kind === 'npc' && e.id === dialogue.npcId);
  const flag = npc?.onCompleteFlag && !state.flags[npc.onCompleteFlag] ? npc.onCompleteFlag : undefined;
  if (npc?.onCompleteFlag) next = setFlag(next, npc.onCompleteFlag);
  return { state: next, events: [flag ? { type: 'talk-end', flag } : { type: 'talk-end' }] };
}

function tryOpenDoor(state: GameState, map: GameMap, door: DoorEntity): { state: GameState; events: GameEvent[] } {
  const mapState = state.mapStates[map.id];
  if (isDoorOpen(door, state, map)) {
    return { state, events: [{ type: 'already-done' }] };
  }
  if (door.requiresArtifact && state.inventory.includes(door.requiresArtifact)) {
    const nextMapState = { ...(mapState ?? emptyMapState()), openedDoors: { ...(mapState?.openedDoors ?? {}), [door.id]: true as const } };
    return {
      state: { ...state, mapStates: { ...state.mapStates, [map.id]: nextMapState } },
      events: [{ type: 'door-open', doorId: door.id }],
    };
  }
  return { state, events: [{ type: 'door-locked', message: door.lockedMessage ?? "It won't budge. Something's missing." }] };
}

function pullSwitch(state: GameState, sw: SwitchEntity): { state: GameState; events: GameEvent[] } {
  if (state.flags[sw.setsFlag]) return { state, events: [{ type: 'already-done' }] };
  return { state: setFlag(state, sw.setsFlag), events: [{ type: 'switch-on', switchId: sw.id }] };
}

function isTrapTrigger(map: GameMap, pos: Vec2): boolean {
  return map.entities.some((e) => e.kind === 'trap' && !!e.triggers?.some((t) => t.x === pos.x && t.y === pos.y));
}

/**
 * Bat a pebble and it skitters off in the direction CK is facing until
 * something stops it: a wall, a solid thing, a pit (gone), or a trap's
 * trigger — which it sets off, on itself. The cheapest way there is to
 * find out whether those odd-looking bricks are what you think they are.
 */
function kickPebble(state: GameState, map: GameMap, deco: DecorationEntity, at: Vec2): { state: GameState; events: GameEvent[] } {
  const dir = state.player.facing;
  const mapState = mapStateOf(state, map.id);
  let cur = at;
  let to: Vec2 | null = at;
  for (let i = 0; i < 12; i++) {
    const nextPos = step(cur, dir);
    const terrain = resolvedTerrainAt(map, mapState, nextPos);
    if (terrain === 'hazard' && !entitiesAt(map, state, nextPos).some((e) => e.kind === 'block')) {
      to = null;
      break;
    }
    const stops =
      terrain === null ||
      terrain === 'wall' ||
      terrain === 'water' ||
      terrain === 'catGap' ||
      terrain === 'exit' ||
      !!dressingAt(map, nextPos)?.solid ||
      entitiesAt(map, state, nextPos).some(
        (e) => (e.kind === 'door' && !isDoorOpen(e, state, map)) || e.kind === 'npc' || e.kind === 'block' || (e.kind === 'decoration' && !e.walkable),
      ) ||
      (nextPos.x === state.player.pos.x && nextPos.y === state.player.pos.y);
    if (stops) break;
    cur = nextPos;
    to = cur;
    if (isTrapTrigger(map, cur)) break;
  }
  let next: GameState = {
    ...state,
    mapStates: { ...state.mapStates, [map.id]: { ...mapState, movedDecorations: { ...mapState.movedDecorations, [deco.id]: to } } },
  };
  const events: GameEvent[] = [{ type: 'kick', from: at, to }];
  if (to) next = armTrapsAt(map, next, to, next.safe ?? next.player.pos, events);
  return { state: next, events };
}

function inspectDecoration(state: GameState, map: GameMap, deco: DecorationEntity, at: Vec2): { state: GameState; events: GameEvent[] } {
  if (deco.kick) return kickPebble(state, map, deco, at);
  const mapState = mapStateOf(state, map.id);
  const used = !!mapState.usedDecorations[deco.id];
  const oneShot = !!(deco.givesItem || deco.setsFlag || deco.warpTo);

  if (oneShot && used) {
    return { state, events: [{ type: 'flavor', line: deco.afterLine ?? deco.line ?? '...' }] };
  }

  let next = state;
  const events: GameEvent[] = [];
  if (oneShot) {
    next = {
      ...next,
      mapStates: { ...next.mapStates, [map.id]: { ...mapState, usedDecorations: { ...mapState.usedDecorations, [deco.id]: true } } },
    };
  }
  if (deco.line && oneShot) events.push({ type: 'flavor', line: deco.line });
  if (deco.givesItem) {
    next = addItem(next, deco.givesItem);
    events.push({ type: 'knock', itemId: deco.givesItem });
  }
  if (deco.setsFlag) next = setFlag(next, deco.setsFlag);
  if (deco.clueId) {
    next = addClue(next, deco.clueId);
    events.push({ type: 'clue', clueId: deco.clueId });
  }
  if (deco.warpTo) {
    next = enterMap(next, deco.warpTo.mapId, deco.warpTo.pos, deco.warpTo.facing ?? 'down');
    events.push({ type: 'warp', toMap: deco.warpTo.mapId });
  }
  if (events.length === 0) events.push({ type: 'flavor', line: deco.line ?? '...' });
  return { state: next, events };
}

export function attemptInteract(maps: MapRegistry, state: GameState): { state: GameState; events: GameEvent[] } {
  if (state.dialogue) return advanceDialogue(maps, state);

  const map = maps[state.mapId]!;
  const ahead = step(state.player.pos, state.player.facing);
  let candidates: Entity[] = entitiesAt(map, state, ahead);
  let at = ahead;
  if (candidates.length === 0) {
    candidates = entitiesAt(map, state, state.player.pos);
    at = state.player.pos;
  }

  const npc = candidates.find((e): e is NpcEntity => e.kind === 'npc');
  if (npc) return startDialogue(state, npc);

  const door = candidates.find((e): e is DoorEntity => e.kind === 'door');
  if (door) return tryOpenDoor(state, map, door);

  const sw = candidates.find((e): e is SwitchEntity => e.kind === 'switch');
  if (sw) return pullSwitch(state, sw);

  const clue = candidates.find((e): e is Extract<Entity, { kind: 'clueNote' }> => e.kind === 'clueNote');
  if (clue) return { state: addClue(state, clue.clueId), events: [{ type: 'clue', clueId: clue.clueId }] };

  const deco = candidates.find((e): e is DecorationEntity => e.kind === 'decoration');
  if (deco) return inspectDecoration(state, map, deco, at);

  // In the dark, once Pip has shown how, CK mews and listens; that beats sniffing the scenery.
  if (canMew(map, state)) return { state, events: [{ type: 'echo' }] };

  // Set dressing is scenery, not a puzzle: CK gives it a sniff and moves on.
  if (dressingAt(map, ahead) || dressingAt(map, state.player.pos)) return { state, events: [{ type: 'sniff' }] };

  return { state, events: [] };
}

/** The flag Pip sets: CK knows that the dark answers a mew. */
export const ECHO_FLAG = 'learnedEcho';

export function canMew(map: GameMap, state: GameState): boolean {
  return !!map.dark && !!state.flags[ECHO_FLAG];
}
