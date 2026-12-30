import { describe, expect, it } from 'vitest';
import { attemptInteract, pickLines } from '@/game/interact';
import { getItem, SHINY_IDS } from '@/content/items';
import { MAPS } from '@/content/maps';
import type { NpcEntity } from '@/game/types';
import { CTX, baseState } from './fixtures';

describe('attemptInteract', () => {
  it('starts a conversation when facing an NPC', () => {
    const state = baseState({ player: { pos: { x: 2, y: 1 }, facing: 'left' } });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next.dialogue).toEqual({ npcId: 'npc1', lines: ['Hi there.', 'See you around.'], index: 0 });
    expect(events).toEqual([{ type: 'talk-start' }]);
  });

  it('advances through dialogue lines and sets the completion flag at the end', () => {
    const started = attemptInteract(CTX.maps, baseState({ player: { pos: { x: 2, y: 1 }, facing: 'left' } }));
    const advanced = attemptInteract(CTX.maps, started.state);
    expect(advanced.state.dialogue?.index).toBe(1);
    expect(advanced.events).toEqual([]);

    const closed = attemptInteract(CTX.maps, advanced.state);
    expect(closed.state.dialogue).toBeNull();
    expect(closed.state.flags.metGuide).toBe(true);
    expect(closed.events).toEqual([{ type: 'talk-end', flag: 'metGuide' }]);
  });

  it('the NPC vanishes once its completion flag is set', () => {
    const state = baseState({ flags: { metGuide: true } });
    const map = CTX.maps.room1!;
    const npcStillThere = map.entities.some((e) => e.kind === 'npc' && e.id === 'npc1');
    expect(npcStillThere).toBe(true); // the map definition is unchanged...
    const facing = attemptInteract(CTX.maps, { ...state, player: { pos: { x: 2, y: 1 }, facing: 'left' } });
    expect(facing.state.dialogue).toBeNull(); // ...but interacting finds nobody there anymore.
  });

  it('refuses to open a door without the required artifact or flag', () => {
    const state = baseState({ player: { pos: { x: 6, y: 2 }, facing: 'up' } });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next.mapStates.room1?.openedDoors.door1).toBeUndefined();
    expect(events).toEqual([{ type: 'door-locked', message: 'Locked tight.' }]);
  });

  it('opens a door once CK is carrying the required artifact', () => {
    const state = baseState({ player: { pos: { x: 6, y: 2 }, facing: 'up' }, inventory: ['key1'] });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next.mapStates.room1?.openedDoors.door1).toBe(true);
    expect(events).toEqual([{ type: 'door-open', doorId: 'door1' }]);
  });

  it('a switch opens its linked door via flag, no artifact needed', () => {
    const pulled = attemptInteract(CTX.maps, baseState({ player: { pos: { x: 3, y: 4 }, facing: 'left' } }));
    expect(pulled.state.flags.leverPulled).toBe(true);
    expect(pulled.events).toEqual([{ type: 'switch-on', switchId: 'switch1' }]);

    const doorAttempt = attemptInteract(CTX.maps, { ...pulled.state, player: { pos: { x: 6, y: 2 }, facing: 'up' } });
    expect(doorAttempt.events).toEqual([{ type: 'already-done' }]);
  });

  it('pulling the same switch twice reports already-done', () => {
    const once = attemptInteract(CTX.maps, baseState({ player: { pos: { x: 3, y: 4 }, facing: 'left' } }));
    const twice = attemptInteract(CTX.maps, once.state);
    expect(twice.events).toEqual([{ type: 'already-done' }]);
  });

  it('reads a clue note and adds it to the journal', () => {
    const state = baseState({ player: { pos: { x: 3, y: 3 }, facing: 'down' } });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next.clues).toEqual(['clueA']);
    expect(events).toEqual([{ type: 'clue', clueId: 'clueA' }]);
  });

  it('inspects a decoration for a clue', () => {
    const state = baseState({ player: { pos: { x: 5, y: 3 }, facing: 'down' } });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next.clues).toEqual(['clueB']);
    expect(events).toEqual([{ type: 'clue', clueId: 'clueB' }]);
  });

  it('does nothing when facing empty floor', () => {
    const state = baseState({ player: { pos: { x: 4, y: 4 }, facing: 'down' } });
    const { state: next, events } = attemptInteract(CTX.maps, state);
    expect(next).toBe(state);
    expect(events).toEqual([]);
  });
});

describe('people notice what CK has found', () => {
  const magpie = (): NpcEntity => MAPS.meadow!.entities.find((e): e is NpcEntity => e.kind === 'npc' && e.sprite === 'magpie')!;
  const dad = (): NpcEntity => MAPS.home!.entities.find((e): e is NpcEntity => e.id === 'npc_dad_home')!;

  it('the magpie stops asking about a bottlecap CK is already carrying', () => {
    const before = pickLines(magpie(), baseState());
    const after = pickLines(magpie(), baseState({ inventory: ['shiny_bottlecap'] }));
    expect(before.length).toBeGreaterThan(0);
    expect(after).not.toEqual(before);
  });

  it('Dad recognises only the things CK really brought home', () => {
    const none = pickLines(dad(), baseState());
    const some = pickLines(dad(), baseState({ inventory: ['shiny_watch'] }));
    const lots = pickLines(dad(), baseState({ inventory: ['shiny_watch', 'shiny_compass', 'shiny_tooth', 'keepers_bell'] }));
    expect(some.length).toBe(none.length + 1);
    expect(lots.length).toBe(none.length + 4);
    expect(some.some((l) => l.includes('WATCH'))).toBe(true);
    expect(none.some((l) => l.includes('WATCH'))).toBe(false);
    expect(some.at(-1)).toMatch(/Did you miss me\?$/);
  });

  it('after the ending Dad has something new to say, and only hints at what is still out there', () => {
    const flags = { gameComplete: true };
    const missing = pickLines(dad(), baseState({ flags }));
    const all = pickLines(dad(), baseState({ flags, inventory: [...SHINY_IDS] }));
    expect(missing).not.toEqual(pickLines(dad(), baseState()));
    expect(all.length).toBeGreaterThan(0);
    expect(all.length).toBeLessThan(missing.length);
  });

  it('every condition names an item that exists', () => {
    for (const map of Object.values(MAPS)) {
      for (const e of map.entities) {
        if (e.kind !== 'npc') continue;
        for (const set of e.flagLines ?? []) if (set.item) expect(getItem(set.item), set.item).toBeDefined();
        for (const line of [...e.lines, ...(e.flagLines ?? []).flatMap((s) => s.lines)]) {
          if (typeof line === 'string') continue;
          for (const id of [line.has, line.lacks]) if (id) expect(getItem(id), id).toBeDefined();
        }
      }
    }
  });
});
