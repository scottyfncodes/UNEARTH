import { describe, expect, it } from 'vitest';
import { MAPS } from '@/content/maps';
import { createEngineContext } from '@/content/initialState';
import { pawAffordance } from '@/game/affordance';
import { BED, DAD_SPOT, REUNION, reunionAt, shotAt } from '@/render/reunion';
import { baseState } from '../game/fixtures';

const R = REUNION;
const every = (from: number, to: number, fn: (t: number) => void) => {
  for (let t = from; t < to; t += 1 / 60) fn(t);
};

describe('the reunion', () => {
  it('runs in the order it is written', () => {
    const times = Object.values(R);
    expect(times).toEqual([...times].sort((a, b) => a - b));
    // Long enough to land, short enough not to be a cutscene.
    expect(R.speak).toBeLessThan(12);
  });

  it('CK hears him before anybody sees him, and then neither of them moves', () => {
    expect(reunionAt(R.ear + 0.05).ck.act).toBe('ear');
    expect(reunionAt(R.ear + 0.05).dad).toBeNull();
    every(R.see, R.rise, (t) => {
      const { ck, dad } = reunionAt(t);
      expect(ck).toMatchObject({ act: 'sit', pos: BED });
      expect(dad).toMatchObject({ pos: DAD_SPOT, walking: false, pose: 'stand' });
    });
  });

  it('nobody ever jumps: CK and Dad cross the room in one unbroken movement', () => {
    let before = reunionAt(0);
    every(1 / 60, R.speak, (t) => {
      const f = reunionAt(t);
      expect(Math.hypot(f.ck.pos.x - before.ck.pos.x, f.ck.pos.y - before.ck.pos.y)).toBeLessThan(0.25);
      if (f.dad && before.dad) expect(Math.abs(f.dad.pos.y - before.dad.pos.y)).toBeLessThan(0.1);
      before = f;
    });
  });

  it('Dad is down with his arms open before CK gets there, and CK ends up in his lap', () => {
    expect(reunionAt(R.leap).dad!.pose).toBe('open');
    expect(reunionAt(R.leap).ck.lap).toBeNull();
    expect(reunionAt(R.contact).dad!.pose).toBe('hold');
    expect(reunionAt(R.contact).ck.lap).not.toBeNull();
  });

  it('CK goes all the way round before lying down, exactly as it did in the Hollow', () => {
    const faced = new Set<string>();
    every(R.circle, R.lie, (t) => faced.add(reunionAt(t).ck.facing));
    expect(faced.size).toBe(4);
    expect(['content', 'blink']).toContain(reunionAt(R.settled + 1).ck.act);
  });

  it('asked whether it missed him, CK answers with its forehead, and then a slow blink', () => {
    expect(reunionAt(60, 0.5).ck.act).toBe('bunt');
    expect(reunionAt(60, 2).ck.act).toBe('blink');
    expect(reunionAt(60, 2).dad!.eyesShut).toBe(true);
  });

  it('is the closest the game ever gets, with the two of them in the middle of the picture', () => {
    const last = shotAt(R.speak);
    every(0, R.speak, (t) => expect(shotAt(t).zoom).toBeLessThanOrEqual(last.zoom + 1e-9));
    expect(last.focus.x).toBe(DAD_SPOT.x);
    // Both of them fit in the wide shot on the narrowest phone (nine tiles at the usual distance).
    const wide = shotAt(R.see + 0.1);
    const half = 9 / wide.zoom / 2;
    expect(DAD_SPOT.x).toBeGreaterThan(wide.focus.x + 0.5 - half);
    expect(BED.x + 1).toBeLessThan(wide.focus.x + 0.5 + half);
  });

  it('cuts between the shots rather than gliding when motion is reduced', () => {
    const zooms = new Set<number>();
    every(0, R.speak, (t) => zooms.add(shotAt(t, true).zoom));
    expect(zooms.size).toBeLessThanOrEqual(4);
  });

  it('leaves the game exactly where the picture does: CK beside Dad, with somebody to talk to', () => {
    const hollow = MAPS.vault!.entities.find((e) => e.id === 'deco_hollow' || (e.kind === 'decoration' && e.spriteId === 'hollow'));
    const warp = hollow?.kind === 'decoration' ? hollow.warpTo! : null;
    const dad = MAPS.home!.entities.find((e) => e.id === 'npc_dad_home')!;
    expect(dad.pos).toEqual(DAD_SPOT);
    expect(MAPS.home!.entities.find((e) => e.id === 'deco_bed')!.pos).toEqual(BED);
    const s = baseState({ mapId: 'home', player: { pos: warp!.pos, facing: warp!.facing! }, flags: { napTaken: true } });
    expect(pawAffordance(createEngineContext().maps, s)?.verb).toBe('Talk');
  });
});
