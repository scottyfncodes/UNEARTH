import { beforeEach, describe, expect, it } from 'vitest';
import { KEEPER_GAP, KEEPERS_FROM, NAP_CIRCLE, NAP_SECONDS, stage } from '@/render/stage';

const run = (seconds: number, dt = 0.05) => {
  for (let t = 0; t < seconds; t += dt) stage.step(dt);
};

describe('stage directions', () => {
  beforeEach(() => stage.clear());

  it('walks somebody in: hidden until they arrive, one footstep per tile, then the real one takes over', () => {
    let steps = 0;
    let arrived = 0;
    stage.walk({
      sprite: 'dadGroceries',
      hides: 'npc_dad_home',
      path: [
        { x: 7, y: 10 },
        { x: 7, y: 9 },
        { x: 8, y: 9 },
      ],
      secondsPerTile: 0.3,
      delay: 1,
      onStep: () => steps++,
      onArrive: () => arrived++,
    });
    // Waiting outside: nobody in the room, and nobody standing by the bed either.
    expect(stage.walkerInfo()).toBeNull();
    expect(stage.isHidden('npc_dad_home')).toBe(true);
    run(1.2);
    expect(stage.walkerInfo()!.pos.x).toBe(7);
    expect(stage.walkerInfo()!.pos.y).toBeLessThan(10);
    run(1);
    expect(steps).toBe(2);
    expect(arrived).toBe(1);
    expect(stage.walkerInfo()).toBeNull();
    expect(stage.isHidden('npc_dad_home')).toBe(false);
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
  });

  it('leaving the room ends whatever was being acted out', () => {
    stage.startNap({ x: 1, y: 1 });
    stage.setAsleep(true);
    stage.walk({ sprite: 'dad', hides: 'x', path: [{ x: 0, y: 0 }, { x: 1, y: 0 }], secondsPerTile: 1 });
    stage.clear();
    expect(stage.napInfo()).toBeNull();
    expect(stage.isAsleep()).toBe(false);
    expect(stage.isHidden('x')).toBe(false);
  });
});
