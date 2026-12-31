/**
 * Stage directions. The engine's story beats are instant: Dad is there, then
 * a flag is set and he isn't; CK is in the Hollow, then CK is at home. This
 * is what happens *between* those two states, for the eye only: someone
 * walking to a door, a cat circling before it lies down. Nothing here can
 * change the game, so a reload halfway through loses nothing but the walk.
 */
import type { Direction, Vec2 } from '@/game/types';
import { REUNION, reunionAt, shotAt, type ReunionFrame } from './reunion';

interface Walker {
  sprite: string;
  path: Vec2[];
  /** Seconds since setting off. */
  t: number;
  secondsPerTile: number;
  /** Fades out over the last tile: gone through a door. */
  leaves?: boolean;
  onStep?: () => void;
  onArrive?: () => void;
  stepped: number;
}

let walker: Walker | null = null;
let reunion: { t: number; answered: number | null; cues: { at: number; run: () => void }[] } | null = null;
let nap: { t: number; at: Vec2 } | null = null;

/** The nap, in seconds: circle on the spot like any cat, lie down, and be still for a while. */
export const NAP_CIRCLE = 1.5;
export const NAP_SECONDS = 5.9;
/** When the first keeper answers, and how long until the next one does. */
export const KEEPERS_FROM = 2;
export const KEEPER_GAP = 0.36;
/** Last of all, drifting off, who CK is thinking about. */
export const NAP_THOUGHT = 4.1;
const CIRCLE: Direction[] = ['down', 'left', 'up', 'right'];

export const stage = {
  walk(w: Omit<Walker, 't' | 'stepped'>): void {
    walker = { ...w, t: 0, stepped: 0 };
  },
  /** CK in its own bed, and Dad on the other side of the door. `cues` fire as the scene reaches them. */
  startReunion(cues: Partial<Record<keyof typeof REUNION, () => void>>): void {
    reunion = {
      t: 0,
      answered: null,
      cues: (Object.keys(cues) as (keyof typeof REUNION)[])
        .map((k) => ({ at: REUNION[k], run: cues[k]! }))
        .sort((a, b) => a.at - b.at),
    };
  },
  /** "Did you miss me?" */
  answer(): void {
    if (reunion) reunion.answered = 0;
  },
  reunionInfo(): ReunionFrame | null {
    return reunion && reunionAt(reunion.t, reunion.answered);
  },
  /** Where the camera is held, and how close, while something is being acted out. */
  shot(cut = false): { focus: Vec2; zoom: number } | null {
    if (reunion) return shotAt(reunion.t, cut);
    // Leaning in, slowly, on a cat going to sleep.
    if (nap && !cut) {
      const k = Math.min(1, Math.max(0, (nap.t - NAP_CIRCLE) / (NAP_SECONDS - NAP_CIRCLE)));
      return { focus: nap.at, zoom: 1 + 0.5 * k * k * (3 - 2 * k) };
    }
    return null;
  },
  /** CK hops down; Dad gets up. */
  endReunion(): void {
    reunion = null;
  },
  startNap(at: Vec2): void {
    nap = { t: 0, at };
  },
  /** Leaving the room ends whatever was being acted out in it. */
  clear(): void {
    walker = null;
    nap = null;
    reunion = null;
  },
  napInfo(): { at: Vec2; t: number; facing: Direction; lying: boolean } | null {
    if (!nap) return null;
    return { at: nap.at, t: nap.t, facing: CIRCLE[Math.floor(nap.t / 0.19) % 4]!, lying: nap.t >= NAP_CIRCLE };
  },
  /** The Dad who is acting stands in for the Dad who can be talked to. */
  isHidden(entityId: string): boolean {
    return !!reunion && entityId === 'npc_dad_home';
  },
  walkerInfo(): { sprite: string; pos: Vec2; alpha: number; bob: number } | null {
    if (!walker) return null;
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
    if (reunion) {
      reunion.t += dt;
      if (reunion.answered !== null) reunion.answered += dt;
      while (reunion?.cues.length && reunion.cues[0]!.at <= reunion.t) reunion.cues.shift()!.run();
    }
    if (!walker) return;
    walker.t += dt;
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
