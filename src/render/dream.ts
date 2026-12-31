/**
 * The dream, drawn as the keepers would have painted it: ochre plaster, one
 * red-brown pigment, a border of eared circles. The small cat sets off as
 * paint and gets its colours back one shiny at a time, and by the time it
 * reaches the door it is CK.
 */
import { hash } from './pixel';
import { drawCK, silhouette } from './ck';
import { itemSprite } from './sprites';
import type { Direction } from '@/game/types';

const PLASTER = '#d8b472';
const PLASTER_L = '#e4c589';
const PLASTER_D = '#c49d5c';
const PAINT = '#7a3a2a';
const PAINT_SOFT = 'rgba(122,58,42,0.45)';
const LIGHT = '#fff3cf';
const CK_SIZE = 24;

interface Point {
  x: number;
  y: number;
}

export interface DreamScene {
  w: number;
  h: number;
  /** Corners of the trail, from the Hollow to the front door. */
  path: Point[];
  length: number;
  shinies: { sprite: string; pos: Point; at: number }[];
  sets: number;
  arrives: number;
  ends: number;
  wall: HTMLCanvasElement;
}

/** The trail switches back up the wall, bottom to top, like a strip of picture writing. */
export function trailPath(w: number, h: number): Point[] {
  const top = Math.max(50, Math.round(h * 0.2));
  const bottom = h - Math.max(40, Math.round(h * 0.16));
  const side = Math.max(24, Math.round((w - 220) / 2));
  const rows = 4;
  const pts: Point[] = [];
  for (let r = 0; r < rows; r++) {
    const y = Math.round(bottom - ((bottom - top) * r) / (rows - 1));
    const ends = [side, w - side];
    if (r % 2) ends.reverse();
    pts.push({ x: ends[0]!, y }, { x: ends[1]!, y });
  }
  return pts;
}

export function pathLength(path: Point[]): number {
  return path.slice(1).reduce((sum, p, i) => sum + Math.abs(p.x - path[i]!.x) + Math.abs(p.y - path[i]!.y), 0);
}

/** Where someone who has walked `d` along the trail is, and which way they face. */
export function alongPath(path: Point[], d: number): { pos: Point; facing: Direction } {
  let left = Math.max(0, d);
  let facing: Direction = 'right';
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!;
    const b = path[i]!;
    const len = Math.abs(b.x - a.x) + Math.abs(b.y - a.y);
    if (len === 0) continue;
    facing = b.y < a.y ? 'up' : b.x > a.x ? 'right' : 'left';
    if (left <= len) return { pos: { x: a.x + ((b.x - a.x) * left) / len, y: a.y + ((b.y - a.y) * left) / len }, facing };
    left -= len;
  }
  return { pos: path[path.length - 1]!, facing };
}

/** Where and when each shiny is reached, before anything is painted. */
export function planDream(sprites: string[], w: number, h: number): Omit<DreamScene, 'wall'> {
  const path = trailPath(w, h);
  const length = pathLength(path);
  // More found, longer dream, but never a slog.
  const sets = 0.9;
  const arrives = sets + 3.6 + sprites.length * 0.25;
  const shinies = sprites.map((sprite, i) => {
    const d = (length * (i + 1)) / (sprites.length + 1);
    return { sprite, pos: alongPath(path, d).pos, at: sets + ((arrives - sets) * d) / length };
  });
  return { w, h, path, length, shinies, sets, arrives, ends: arrives + 1.1 };
}

export function createDream(sprites: string[], w: number, h: number): DreamScene {
  const plan = planDream(sprites, w, h);
  return { ...plan, wall: paintWall(w, h, plan.path, plan.length) };
}

function earedCircle(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillRect(x + 1, y, 1, 2);
  ctx.fillRect(x + 5, y, 1, 2);
  ctx.fillRect(x + 1, y + 2, 5, 1);
  ctx.fillRect(x, y + 3, 1, 3);
  ctx.fillRect(x + 6, y + 3, 1, 3);
  ctx.fillRect(x + 1, y + 6, 5, 1);
}

/** Everything that doesn't move: plaster, cracks, borders, the dotted trail, the Hollow it starts from. */
function paintWall(w: number, h: number, path: Point[], length: number): HTMLCanvasElement {
  const wall = document.createElement('canvas');
  wall.width = w;
  wall.height = h;
  const ctx = wall.getContext('2d')!;
  ctx.fillStyle = PLASTER;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 26; i++) {
    ctx.fillStyle = hash(i, 5) > 0.5 ? PLASTER_L : PLASTER_D;
    ctx.fillRect(Math.floor(hash(i, 1) * w), Math.floor(hash(i, 2) * h), hash(i, 3) > 0.7 ? 2 : 1, 1);
  }
  // Two cracks, wandering in from the edges the way old plaster goes.
  ctx.fillStyle = '#a07a40';
  for (const [sx, sy, dir] of [[0, h * 0.34, 1], [w - 1, h * 0.7, -1]] as const) {
    let x: number = sx;
    let y: number = Math.floor(sy);
    for (let i = 0; i < w * 0.3; i++) {
      ctx.fillRect(x, y, 1, 1);
      x += dir;
      if (hash(i, sy) > 0.55) y += hash(i, sy, 2) > 0.45 ? 1 : -1;
    }
  }
  // Border bands of the keepers' mark, top and bottom.
  ctx.fillStyle = PAINT;
  for (const y of [10, h - 22]) {
    ctx.fillRect(0, y, w, 1);
    ctx.fillRect(0, y + 12, w, 1);
    const n = Math.floor((w - 6) / 13);
    const x0 = Math.floor((w - (n * 13 - 6)) / 2);
    for (let i = 0; i < n; i++) earedCircle(ctx, x0 + i * 13, y + 3);
  }
  // The trail itself: a line of small dabs.
  ctx.fillStyle = PAINT_SOFT;
  for (let d = 0; d < length; d += 6) {
    const { pos } = alongPath(path, d);
    ctx.fillRect(Math.round(pos.x) - 1, Math.round(pos.y) - 1, 2, 2);
  }
  // Where the small cat set out from.
  const from = path[0]!;
  ctx.fillStyle = PAINT_SOFT;
  ctx.fillRect(from.x - 13, from.y + 6, 26, 2);
  ctx.fillRect(from.x - 15, from.y + 4, 3, 2);
  ctx.fillRect(from.x + 12, from.y + 4, 3, 2);
  return wall;
}

/** The front door at the end of the trail, with the light on. */
function drawDoor(ctx: CanvasRenderingContext2D, at: Point, glow: number): void {
  const x = Math.round(at.x) - 16;
  const y = Math.round(at.y) - 26;
  ctx.fillStyle = PAINT;
  ctx.fillRect(x + 3, y, 26, 2);
  ctx.fillRect(x + 1, y + 2, 30, 2);
  ctx.fillRect(x, y + 4, 32, 35);
  ctx.fillStyle = '#e8a24a';
  ctx.fillRect(x + 3, y + 5, 26, 34);
  ctx.globalAlpha = glow;
  ctx.fillStyle = LIGHT;
  ctx.fillRect(x + 4, y + 6, 24, 33);
  // Nothing on the trail is what the small cat is really following.
  ctx.globalAlpha = Math.min(1, Math.max(0, (glow - 0.55) / 0.3));
  ctx.drawImage(silhouette('dad', PAINT), x + 4, y + 15, 24, 24);
  ctx.globalAlpha = 1;
}

let ink: HTMLCanvasElement | null = null;

/** CK at `size`, as a single flat colour of paint. */
function drawPainted(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, pose: Parameters<typeof drawCK>[4]): void {
  ink ??= document.createElement('canvas');
  ink.width = size;
  ink.height = size;
  const c = ink.getContext('2d')!;
  drawCK(c, 0, 0, size, pose);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = PAINT;
  c.fillRect(0, 0, size, size);
  ctx.drawImage(ink, x, y);
}

export function drawDream(ctx: CanvasRenderingContext2D, scene: DreamScene, t: number): void {
  const { w, h, path, length } = scene;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(scene.wall, 0, 0);
  const walked = Math.min(1, Math.max(0, (t - scene.sets) / (scene.arrives - scene.sets)));
  const door = path[path.length - 1]!;
  drawDoor(ctx, door, 0.25 + walked * 0.75);

  for (const s of scene.shinies) {
    const since = t - s.at;
    const x = Math.round(s.pos.x);
    const y = Math.round(s.pos.y);
    if (since < 0) {
      // Not yet a thing: a dab of paint where a thing will be.
      ctx.fillStyle = PAINT;
      ctx.fillRect(x - 3, y - 2, 6, 4);
      ctx.fillRect(x - 2, y - 3, 4, 6);
      continue;
    }
    const pop = Math.max(0, 1 - since / 0.35);
    if (since < 0.5) {
      ctx.fillStyle = `rgba(255,246,214,${0.9 - since * 1.8})`;
      const r = 8 + since * 22;
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r), 2, 2);
      }
    }
    ctx.drawImage(itemSprite(s.sprite), x - 8, Math.round(y - 8 - Math.sin(pop * Math.PI) * 6));
  }

  const { pos, facing } = alongPath(path, walked * length);
  const pose = { facing, walking: t > scene.sets && walked < 1, time: t + 0.2 };
  const cx = Math.round(pos.x - CK_SIZE / 2);
  const cy = Math.round(pos.y - CK_SIZE / 2 - 4);
  if (walked < 1) {
    drawPainted(ctx, cx, cy, CK_SIZE, pose);
    ctx.globalAlpha = Math.min(1, walked * 1.15);
    drawCK(ctx, cx, cy, CK_SIZE, pose);
    ctx.globalAlpha = 1;
  }

  // Through the door, and the light comes out to meet you.
  const out = Math.min(1, Math.max(0, (t - scene.arrives) / 0.8));
  if (out > 0) {
    ctx.fillStyle = LIGHT;
    ctx.beginPath();
    ctx.arc(door.x, door.y - 6, 12 + Math.hypot(w, h) * out * out, 0, Math.PI * 2);
    ctx.fill();
  }
  // The wall comes up out of the dark CK fell asleep in.
  if (t < 0.7) {
    ctx.fillStyle = `rgba(20,11,4,${1 - t / 0.7})`;
    ctx.fillRect(0, 0, w, h);
  }
}
