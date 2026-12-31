import { beforeEach, describe, expect, it } from 'vitest';
import { REUNION } from '@/render/reunion';
import { KEEPER_GAP, KEEPERS_FROM, NAP_CIRCLE, NAP_SECONDS, NAP_THOUGHT, stage } from '@/render/stage';

const run = (seconds: number, dt = 0.05) => {
  for (let t = 0; t < seconds; t += dt) stage.step(dt);
};

describe('stage directions', () => {
  beforeEach(() => stage.clear());

  it('walks somebody across a room: one footstep per tile, and then they have arrived', () => {
    let steps = 0;
    let arrived = 0;
    stage.walk({
      sprite: 'dad',
      path: [
        { x: 7, y: 10 },
        { x: 7, y: 9 },
        { x: 8, y: 9 },
      ],
      secondsPerTile: 0.3,
      onStep: () => steps++,
      onArrive: () => arrived++,
    });
    run(0.2);
    expect(stage.walkerInfo()!.pos.x).toBe(7);
    expect(stage.walkerInfo()!.pos.y).toBeLessThan(10);
    run(1);
    expect(steps).toBe(2);
    expect(arrived).toBe(1);
    expect(stage.walkerInfo()).toBeNull();
  });

  it('acts the reunion in order, and keeps the talking Dad out of the picture until it is over', () => {
    const heard: string[] = [];
    const cues = Object.fromEntries(Object.keys(REUNION).map((k) => [k, () => heard.push(k)]));
    stage.startReunion(cues);
    expect(stage.isHidden('npc_dad_home')).toBe(true);
    expect(stage.reunionInfo()!.dad).toBeNull();
    run(REUNION.speak + 0.1);
    expect(heard).toEqual(Object.keys(REUNION));
    // It goes on holding still for as long as Dad has something to say.
    run(30);
    expect(stage.reunionInfo()!.ck.lap).not.toBeNull();
    expect(heard).toHaveLength(Object.keys(REUNION).length);
    stage.endReunion();
    expect(stage.isHidden('npc_dad_home')).toBe(false);
    expect(stage.shot()).toBeNull();
  });

  it('fades somebody out through the door on the last tile', () => {
    stage.walk({ sprite: 'dad', path: [{ x: 7, y: 9 }, { x: 7, y: 10 }, { x: 7, y: 11 }], secondsPerTile: 1, leaves: true });
    run(0.5);
    expect(stage.walkerInfo()!.alpha).toBe(1);
    run(1.3);
    expect(stage.walkerInfo()!.alpha).toBeLessThan(0.4);
  });

  it('CK goes all the way round before lying down, and every keeper answers before the nap is over', () => {
    stage.startNap({ x: 7, y: 7 });
    const faced = new Set<string>();
    for (let t = 0; t < NAP_CIRCLE - 0.1; t += 0.05) {
      faced.add(stage.napInfo()!.facing);
      expect(stage.napInfo()!.lying).toBe(false);
      stage.step(0.05);
    }
    expect(faced.size).toBe(4);
    run(0.3);
    expect(stage.napInfo()!.lying).toBe(true);
    expect(KEEPERS_FROM).toBeGreaterThan(NAP_CIRCLE);
    expect(KEEPERS_FROM + 5 * KEEPER_GAP).toBeLessThan(NAP_SECONDS - 1);
    // CK thinks of Dad once the last keeper has answered, with time to see it.
    expect(NAP_THOUGHT).toBeGreaterThan(KEEPERS_FROM + 5 * KEEPER_GAP);
    expect(NAP_THOUGHT).toBeLessThan(NAP_SECONDS - 1);
  });

  it('leaving the room ends whatever was being acted out', () => {
    stage.startNap({ x: 1, y: 1 });
    stage.startReunion({});
    stage.walk({ sprite: 'dad', path: [{ x: 0, y: 0 }, { x: 1, y: 0 }], secondsPerTile: 1 });
    stage.clear();
    expect(stage.napInfo()).toBeNull();
    expect(stage.reunionInfo()).toBeNull();
    expect(stage.walkerInfo()).toBeNull();
  });
});
