/**
 * CK sees Dad again. The whole scene as a pure function of the seconds since
 * the dream lifted, so it can be drawn, tested and re-timed in one place.
 *
 * It is built as the answer to the Hollow. There: one pool of light, one
 * warm empty space, and a cat going round once before it lies down in it.
 * Here: the light comes in at the front door with somebody standing in it,
 * and the space is a lap.
 */
import type { Direction, Vec2 } from '@/game/types';

/** When each thing happens. The stillest part is the most important: SEE to RUN. */
export const REUNION = {
  whistle: 0.8,
  ear: 1.15,
  wake: 2.0,
  door: 2.5,
  enter: 2.9,
  /** Dad is in the room, CK is sitting up in bed, and neither of them moves. */
  see: 3.7,
  rise: 4.25,
  run: 4.6,
  kneel: 4.8,
  leap: 5.25,
  contact: 5.55,
  circle: 6.75,
  lie: 7.6,
  settled: 8.2,
  /** Long enough to notice that nobody is in a hurry. Then Dad remembers his manners. */
  speak: 10.4,
} as const;

export const BED: Vec2 = { x: 12, y: 8 };
/** Where Dad ends up: the middle of the floor, in the light from the door. */
export const DAD_SPOT: Vec2 = { x: 7, y: 8 };
const DOORSTEP: Vec2 = { x: 7, y: 10.2 };

export type CkAct = 'asleep' | 'ear' | 'awake' | 'sit' | 'greet' | 'gallop' | 'bunt' | 'circle' | 'content' | 'blink';

export interface ReunionFrame {
  ck: {
    act: CkAct;
    facing: Direction;
    /** On the floor, in tiles. */
    pos: Vec2;
    hop: number;
    /** In Dad's lap: drawn as part of him, offset in art pixels. */
    lap: Vec2 | null;
  };
  /** Null while he is still on the other side of the door. */
  dad: { pos: Vec2; pose: 'stand' | 'open' | 'hold'; walking: boolean; eyesShut: boolean; lean: number; hatAskew: boolean } | null;
  /** 0 shut, 1 wide open. */
  door: number;
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const ease = (v: number) => {
  const k = clamp(v);
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const between = (t: number, from: number, to: number) => (t - from) / (to - from);

const CIRCLE: Direction[] = ['left', 'up', 'right', 'down'];

/** Close on CK, wide enough for both of them, then closer than the game ever gets. */
const SHOTS: { from: number; to: number; focus: Vec2; zoom: number }[] = [
  { from: 0, to: 0, focus: { x: 12, y: 7.7 }, zoom: 2 },
  { from: REUNION.door - 0.2, to: REUNION.enter + 0.3, focus: { x: 9.6, y: 7.6 }, zoom: 1.2 },
  { from: REUNION.run + 0.1, to: REUNION.contact + 0.35, focus: { x: 7, y: 7.75 }, zoom: 2.2 },
  { from: REUNION.contact + 0.6, to: REUNION.settled + 2.5, focus: { x: 7, y: 7.75 }, zoom: 2.5 },
];

/** `cut`: no glides between the shots, for anyone who has asked for less motion. */
export function shotAt(t: number, cut = false): { focus: Vec2; zoom: number } {
  let focus = SHOTS[0]!.focus;
  let zoom = SHOTS[0]!.zoom;
  for (const s of SHOTS.slice(1)) {
    const k = cut ? Number(t >= s.from) : ease(between(t, s.from, s.to));
    focus = { x: mix(focus.x, s.focus.x, k), y: mix(focus.y, s.focus.y, k) };
    zoom = mix(zoom, s.zoom, k);
  }
  return { focus, zoom };
}

/** CK pushes its forehead into Dad's face, leans off, and does it again. */
function buntOffset(t: number): Vec2 {
  const push = Math.sin(clamp(t / 1.1) * Math.PI * 2 - Math.PI / 2) * 0.5 + 0.5;
  return { x: 12 - push * 2, y: 5 - push * 1.5 };
}

function ckAt(t: number, answered: number | null): ReunionFrame['ck'] {
  const R = REUNION;
  const bed = { pos: BED, hop: 0, lap: null, facing: 'left' as Direction };
  if (t < R.wake) {
    const flick = (t >= R.ear && t < R.ear + 0.2) || (t >= R.ear + 0.5 && t < R.ear + 0.62);
    return { ...bed, act: flick ? 'ear' : 'asleep' };
  }
  if (t < R.door + 0.2) return { ...bed, act: 'awake' };
  if (t < R.rise) return { ...bed, act: 'sit' };
  if (t < R.run) return { ...bed, act: 'greet' };
  if (t < R.leap) return { ...bed, act: 'gallop', pos: { x: mix(BED.x, 8.4, between(t, R.run, R.leap)), y: BED.y } };
  if (t < R.contact) {
    const k = between(t, R.leap, R.contact);
    return { ...bed, act: 'gallop', pos: { x: mix(8.4, 7.4, k), y: mix(8, 7.75, k) }, hop: Math.sin(k * Math.PI * 0.8) };
  }
  const pos = { x: DAD_SPOT.x + 0.35, y: DAD_SPOT.y - 0.05 };
  const lap = { x: 6, y: 9 };
  if (answered !== null && answered < 1.3) return { act: 'bunt', facing: 'left', pos, hop: 0, lap: buntOffset(answered) };
  if (t < R.circle) return { act: 'bunt', facing: 'left', pos, hop: 0, lap: buntOffset(t - R.contact) };
  if (t < R.lie) return { act: 'circle', facing: CIRCLE[Math.floor((t - R.circle) / 0.21) % 4]!, pos, hop: 0, lap: { x: 6, y: 8 } };
  // The slow blink: eyes half open for a while, then shut for a good long moment.
  const shut = answered !== null || t < R.settled || (t - R.settled) % 4.6 > 2.8;
  return { act: shut ? 'blink' : 'content', facing: 'down', pos, hop: 0, lap };
}

function dadAt(t: number, answered: number | null): ReunionFrame['dad'] {
  const R = REUNION;
  if (t < R.enter) return null;
  const k = clamp(between(t, R.enter, R.see));
  const pos = { x: DAD_SPOT.x, y: mix(DOORSTEP.y, DAD_SPOT.y, k) };
  if (t < R.contact) return { pos, pose: t < R.kneel ? 'stand' : 'open', walking: k < 1, eyesShut: false, lean: 0, hatAskew: false };
  const held = t - R.contact;
  return {
    pos,
    pose: 'hold',
    walking: false,
    // He shuts his eyes when CK reaches him, and again when CK answers.
    eyesShut: held < 2.6 || (answered !== null && answered > 0.2),
    lean: held < 0.12 ? -1 : answered !== null && answered > 1.3 ? 1 : 0,
    hatAskew: true,
  };
}

/** `answered`: seconds since Dad asked whether CK missed him, or null if he hasn't yet. */
export function reunionAt(t: number, answered: number | null = null): ReunionFrame {
  return {
    ck: ckAt(t, answered),
    dad: dadAt(t, answered),
    door: ease(between(t, REUNION.door, REUNION.door + 0.6)),
  };
}
