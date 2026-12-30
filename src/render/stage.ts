/**
 * Stage directions. The engine's story beats are instant: Dad is there, then
 * a flag is set and he isn't; CK is in the Hollow, then CK is at home. This
 * is what happens *between* those two states, for the eye only: someone
 * walking to a door, a cat circling before it lies down. Nothing here can
 * change the game, so a reload halfway through loses nothing but the walk.
 */
import type { Direction, Vec2 } from '@/game/types';

interface Walker {
  sprite: string;
  path: Vec2[];
  /** Seconds since setting off; negative while waiting in the wings. */
  t: number;
  secondsPerTile: number;
  /** The entity this walker is standing in for until it arrives. */
  hides?: string;
  /** Fades out over the last tile: gone through a door. */
  leaves?: boolean;
  onStep?: () => void;
  onArrive?: () => void;
  stepped: number;
}

let walker: Walker | null = null;
let asleep = false;
let nap: { t: number; at: Vec2 } | null = null;

/** The nap, in seconds: circle on the spot like any cat, lie down, and be still for a while. */
export const NAP_CIRCLE = 1.5;
export const NAP_SECONDS = 6.4;
/** When the first keeper answers, and how long until the next one does. */
export const KEEPERS_FROM = 2.3;
export const KEEPER_GAP = 0.5;
const CIRCLE: Direction[] = ['down', 'left', 'up', 'right'];

export const stage = {
  walk(w: Omit<Walker, 't' | 'stepped'> & { delay?: number }): void {
    const { delay = 0, ...rest } = w;
    walker = { ...rest, t: -delay, stepped: 0 };
  },
  /** CK stays curled up, whatever the idle clock says, until told otherwise. */
  setAsleep(on: boolean): void {
    asleep = on;
  },
  isAsleep(): boolean {
    return asleep;
  },
  startNap(at: Vec2): void {
    nap = { t: 0, at };
  },
  /** Leaving the room ends whatever was being acted out in it. */
  clear(): void {
    walker = null;
    nap = null;
    asleep = false;
  },
  napInfo(): { at: Vec2; t: number; facing: Direction; lying: boolean } | null {
    if (!nap) return null;
    return { at: nap.at, t: nap.t, facing: CIRCLE[Math.floor(nap.t / 0.19) % 4]!, lying: nap.t >= NAP_CIRCLE };
  },
  isHidden(entityId: string): boolean {
    return walker?.hides === entityId;
  },
  walkerInfo(): { sprite: string; pos: Vec2; alpha: number; bob: number } | null {
    if (!walker || walker.t < 0) return null;
    const at = Math.min(walker.path.length - 1, walker.t / walker.secondsPerTile);
    const i = Math.min(walker.path.length - 2, Math.floor(at));
    const k = at - i;
    const a = walker.path[i]!;
    const b = walker.path[i + 1]!;
    return {
      sprite: walker.sprite,
      pos: { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k },
      alpha: walker.leaves ? Math.min(1, walker.path.length - 1 - at) : 1,
      // One foot, then the other.
      bob: Math.abs(Math.sin(at * Math.PI * 2)),
    };
  },
  step(dt: number): void {
    if (nap) nap.t += dt;
    if (!walker) return;
    walker.t += dt;
    if (walker.t < 0) return;
    const done = Math.floor(walker.t / walker.secondsPerTile);
    const last = walker.path.length - 1;
    while (walker.stepped < Math.min(done + 1, last)) {
      walker.stepped++;
      walker.onStep?.();
    }
    if (done >= last) {
      const arrived = walker.onArrive;
      walker = null;
      arrived?.();
    }
  },
};
