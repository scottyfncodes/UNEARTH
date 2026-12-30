import { describe, expect, it } from 'vitest';
import { ITEMS, SHINY_IDS } from '@/content/items';
import { MAPS } from '@/content/maps';
import { keeperRing } from '@/render/atmosphere';
import { alongPath, pathLength, planDream, trailPath } from '@/render/dream';
import { heapSpot } from '@/render/entities';

const PHONE = [130, 221] as const;

describe('the dream', () => {
  it('runs from the bottom of the wall to a door at the top, always turning square', () => {
    for (const [w, h] of [PHONE, [130, 281], [427, 240]] as const) {
      const path = trailPath(w, h);
      expect(path[0]!.y).toBeGreaterThan(path[path.length - 1]!.y);
      path.slice(1).forEach((p, i) => expect(p.x === path[i]!.x || p.y === path[i]!.y).toBe(true));
      for (const p of path) {
        expect(p.x).toBeGreaterThanOrEqual(24);
        expect(p.x).toBeLessThanOrEqual(w - 24);
      }
      expect(alongPath(path, 0).pos).toEqual(path[0]);
      expect(alongPath(path, pathLength(path)).pos).toEqual(path[path.length - 1]);
    }
  });

  it('passes every shiny in the order CK found it, with room for all of them', () => {
    const plan = planDream(SHINY_IDS.map((id) => ITEMS[id]!.sprite), ...PHONE);
    expect(plan.shinies.map((s) => s.sprite)).toEqual(SHINY_IDS.map((id) => ITEMS[id]!.sprite));
    plan.shinies.forEach((s, i) => {
      expect(s.at).toBeGreaterThan(i ? plan.shinies[i - 1]!.at : plan.sets);
      for (const other of plan.shinies.slice(i + 1)) expect(Math.hypot(s.pos.x - other.pos.x, s.pos.y - other.pos.y)).toBeGreaterThan(16);
    });
    expect(plan.shinies.at(-1)!.at).toBeLessThan(plan.arrives);
    expect(plan.ends).toBeLessThan(11);
  });

  it('still takes CK home when CK found nothing at all', () => {
    const plan = planDream([], ...PHONE);
    expect(plan.shinies).toEqual([]);
    expect(plan.arrives).toBeGreaterThan(plan.sets + 3);
  });
});

describe('the Hollow and the hoard', () => {
  it('six keepers answer clockwise from the top left, all with a way in to the middle', () => {
    const vault = MAPS.vault!;
    const ring = keeperRing(vault).map((k) => `${k.pos.x},${k.pos.y}`);
    expect(ring).toEqual(['5,5', '9,5', '10,7', '9,9', '5,9', '4,7']);
    for (const beside of ['7,6', '6,7', '8,7', '7,8']) expect(ring).not.toContain(beside);
  });

  it('heaps things without two sharing a spot, however many there are', () => {
    for (const n of [1, 2, 5, SHINY_IDS.length]) {
      const spots = Array.from({ length: n }, (_, i) => heapSpot(i, n));
      expect(new Set(spots.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`)).size).toBe(n);
      for (const s of spots) expect(Math.abs(s.x)).toBeLessThanOrEqual(0.8);
    }
  });
});
