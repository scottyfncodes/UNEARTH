/**
 * Light for the rooms that have it. Dark rooms already get the Sunstone's
 * glow; lit rooms get the light of the place they are: clouds drifting over
 * the meadow, shafts falling through the temple's broken ceiling, the
 * morning coming in through the windows at home — plus a vignette tinted
 * to the region, so each area has its own air.
 */
import type { GameMap, Vec2 } from '@/game/types';
import { TILE_SIZE } from './constants';
import { KEEPER_GAP, KEEPERS_FROM } from './stage';

const T = TILE_SIZE;

export function drawRoomLight(ctx: CanvasRenderingContext2D, map: GameMap, time: number): void {
  if (map.dark) return;
  const W = map.width * T;
  const H = map.height * T;
  switch (map.region) {
    case 'meadow': {
      // Cloud shadows sliding slowly across the grass.
      for (let i = 0; i < 3; i++) {
        const span = W + T * 16;
        const x = ((time * (9 + i * 3) + i * span * 0.37) % span) - T * 8;
        const y = H * (0.2 + i * 0.3) + Math.sin(time * 0.1 + i) * T;
        const rx = T * (4.5 + i);
        const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
        g.addColorStop(0, 'rgba(8,30,18,0.2)');
        g.addColorStop(0.6, 'rgba(8,30,18,0.1)');
        g.addColorStop(1, 'rgba(8,30,18,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, rx * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Warm sun from the top-left.
      ctx.globalCompositeOperation = 'lighter';
      const sun = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(W, H));
      sun.addColorStop(0, 'rgba(255,230,160,0.12)');
      sun.addColorStop(1, 'rgba(255,230,160,0)');
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'temple': {
      // Shafts of daylight through cracks in the ceiling, drifting with the hours.
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 3; i++) {
        const cx = W * (0.2 + i * 0.32) + Math.sin(time * 0.15 + i * 2) * T * 0.6;
        const top = T * 0.5;
        const len = H * 0.75;
        const slant = T * 2.2;
        const g = ctx.createLinearGradient(cx, top, cx + slant, top + len);
        const a = 0.07 + 0.03 * Math.sin(time * 0.6 + i * 1.3);
        g.addColorStop(0, `rgba(255,236,190,${a})`);
        g.addColorStop(1, 'rgba(255,236,190,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - T * 0.35, top);
        ctx.lineTo(cx + T * 0.35, top);
        ctx.lineTo(cx + slant + T * 1.1, top + len);
        ctx.lineTo(cx + slant - T * 1.1, top + len);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    case 'home': {
      // Morning through two windows in the back wall.
      ctx.globalCompositeOperation = 'lighter';
      for (const fx of [0.28, 0.6]) {
        const cx = W * fx;
        const top = T * 1.1;
        const g = ctx.createLinearGradient(cx, top, cx + T * 1.5, top + T * 5);
        g.addColorStop(0, 'rgba(255,214,150,0.16)');
        g.addColorStop(1, 'rgba(255,214,150,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(cx - T * 0.7, top);
        ctx.lineTo(cx + T * 0.7, top);
        ctx.lineTo(cx + T * 2.6, top + T * 5);
        ctx.lineTo(cx + T * 0.4, top + T * 5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      break;
    }
    default:
      break;
  }
}

const TINT: Record<GameMap['region'], string> = {
  home: '24,12,4',
  meadow: '4,18,8',
  well: '6,12,10',
  temple: '6,8,14',
  crypt: '2,4,10',
  vault: '30,18,4',
};

/** Screen-space vignette, tinted to the region. */
export function drawVignette(ctx: CanvasRenderingContext2D, map: GameMap, w: number, h: number): void {
  const r = Math.hypot(w, h) / 2;
  const g = ctx.createRadialGradient(w / 2, h / 2, r * 0.45, w / 2, h / 2, r);
  g.addColorStop(0, `rgba(${TINT[map.region]},0)`);
  g.addColorStop(1, `rgba(${TINT[map.region]},${map.dark ? 0.3 : 0.42})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

// ── the Hollow ────────────────────────────────────────────────────────────

let shade: HTMLCanvasElement | null = null;

function hollowOf(map: GameMap): Vec2 | null {
  return map.entities.find((e) => e.kind === 'decoration' && e.spriteId === 'hollow')?.pos ?? null;
}

/**
 * The keepers left one light on. Everything in the room falls away from the
 * beam, except a little warmth round CK, and round the walls they painted.
 */
export function drawHollowLight(ctx: CanvasRenderingContext2D, map: GameMap, view: { pos: Vec2; camera: Vec2; width: number; height: number; time: number }): void {
  const hollow = hollowOf(map);
  if (!hollow) return;
  shade ??= document.createElement('canvas');
  if (shade.width !== view.width || shade.height !== view.height) {
    shade.width = view.width;
    shade.height = view.height;
  }
  const s = shade.getContext('2d')!;
  s.globalCompositeOperation = 'source-over';
  s.clearRect(0, 0, view.width, view.height);
  s.fillStyle = 'rgba(24,11,6,0.74)';
  s.fillRect(0, 0, view.width, view.height);
  s.globalCompositeOperation = 'destination-out';
  const light = (at: Vec2, radius: number, strength: number) => {
    const x = at.x * T + T / 2 - view.camera.x;
    const y = at.y * T + T / 2 - view.camera.y;
    const r = radius * T;
    const g = s.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.45, `rgba(0,0,0,${strength * 0.62})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    s.fillStyle = g;
    s.fillRect(x - r, y - r, r * 2, r * 2);
  };
  light(hollow, 5 + Math.sin(view.time * 0.5) * 0.12, 1);
  light(view.pos, 2.4, 0.8);
  for (const e of map.entities) if (e.kind === 'decoration' && e.spriteId === 'catMural') light(e.pos, 1.7, 0.7);
  ctx.drawImage(shade, view.camera.x, view.camera.y);
}

/** The keepers in the order they answer: clockwise round the Hollow, starting at the top left. */
export function keeperRing(map: GameMap): { pos: Vec2; mirrored: boolean }[] {
  const mid = hollowOf(map);
  if (!mid) return [];
  const turn = (p: Vec2) => (Math.atan2(p.y - mid.y, p.x - mid.x) + Math.PI * 2 + Math.PI / 2 + 0.95) % (Math.PI * 2);
  return map.entities
    .flatMap((e) => (e.kind === 'decoration' && e.spriteId.startsWith('keeper') ? [{ pos: e.pos, mirrored: e.spriteId === 'keeperL' }] : []))
    .sort((a, b) => turn(a.pos) - turn(b.pos));
}

const BEADS = ['#f2c14e', '#7fd0c4', '#f08a6a', '#b9d873', '#e9a6d0', '#9cc3f5'];

/** While CK sleeps, what each keeper is curled round lights up, one after another. */
export function drawKeeperGlints(ctx: CanvasRenderingContext2D, map: GameMap, napTime: number | null): void {
  if (napTime === null) return;
  keeperRing(map).forEach(({ pos, mirrored }, i) => {
    const t = napTime - KEEPERS_FROM - i * KEEPER_GAP;
    if (t < 0) return;
    const x = pos.x * T + (mirrored ? 3 : 12) * (T / 16) + 1;
    const y = pos.y * T + 11 * (T / 16) + 1;
    const flare = Math.max(0, 1 - t / 0.6);
    ctx.globalCompositeOperation = 'lighter';
    const r = T * (0.55 + flare * 0.7);
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, BEADS[i % BEADS.length]!);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = Math.min(1, t * 6) * (0.5 + flare * 0.4);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = BEADS[i % BEADS.length]!;
    ctx.fillRect(x - 3, y - 3, 6, 6);
    ctx.fillStyle = '#fffbe8';
    ctx.fillRect(x - 1, y - 3, 2, 2);
  });
}

// ── the front door ────────────────────────────────────────────────────────

/** The colour the dream ends on, and the colour the door opens on. */
export const DOORLIGHT = '255,243,207';

/** The door itself, in its frame: shut, or swinging in with the whole day behind it. */
export function drawFrontDoor(ctx: CanvasRenderingContext2D, at: Vec2, open: number): void {
  const x = at.x * T;
  const y = at.y * T;
  ctx.fillStyle = '#2a170d';
  ctx.fillRect(x, y, T, T);
  ctx.fillStyle = `rgba(${DOORLIGHT},${0.35 + open * 0.65})`;
  ctx.fillRect(x + 2, y, T - 4, T);
  // Hinged on the left, so it narrows to its own edge.
  const w = Math.max(4, Math.round(((T - 4) * (1 - open * 0.86)) / 2) * 2);
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(x + 2, y, w, T);
  ctx.fillStyle = '#93603a';
  ctx.fillRect(x + 4, y + 2, Math.max(0, w - 4), 2);
  if (w > 12) {
    ctx.fillStyle = '#5c351d';
    ctx.fillRect(x + 6, y + 8, w - 8, 2);
    ctx.fillRect(x + 6, y + 20, w - 8, 2);
    ctx.fillStyle = '#f2c14e';
    ctx.fillRect(x + w - 4, y + 14, 2, 2);
  }
}

/**
 * The day coming in with whoever opened the door: a fan of it up the floor,
 * and the same pool the beam made in the Hollow. It lies on the boards, under
 * everybody's feet, so nobody standing in it is bleached by it.
 */
export function drawDoorlight(ctx: CanvasRenderingContext2D, at: Vec2, open: number, time: number): void {
  if (open <= 0) return;
  const x = at.x * T + T / 2;
  const y = at.y * T;
  const sway = 1 + Math.sin(time * 0.5) * 0.04;
  ctx.globalCompositeOperation = 'lighter';
  const reach = T * 6 * open;
  // Two fans, one inside the other, so the edge of the light is soft but still made of blocks.
  for (const [spread, strength] of [
    [1.35, 0.14],
    [1, 0.2],
  ] as const) {
    const fan = ctx.createLinearGradient(0, y, 0, y - reach);
    fan.addColorStop(0, `rgba(255,214,130,${strength * open * sway})`);
    fan.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = fan;
    ctx.beginPath();
    ctx.moveTo(x - T * 0.45, y);
    ctx.lineTo(x + T * 0.45, y);
    ctx.lineTo(x + T * (0.45 + 2 * open) * spread, y - reach);
    ctx.lineTo(x - T * (0.45 + 1.6 * open) * spread, y - reach);
    ctx.closePath();
    ctx.fill();
  }
  const pool = ctx.createRadialGradient(x, y - T * 1.2, 0, x, y - T * 1.2, T * 3.4);
  pool.addColorStop(0, `rgba(255,214,130,${0.22 * open * sway})`);
  pool.addColorStop(1, 'rgba(255,214,130,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(x - T * 3.4, y - T * 4.6, T * 6.8, T * 4.6);
  ctx.globalCompositeOperation = 'source-over';
}

/** The house as the Hollow left it: dusky, with one light. It falls away from the door, and the door reaches CK's bed. */
export function drawHouseDusk(ctx: CanvasRenderingContext2D, map: GameMap, at: Vec2, open: number): void {
  const x = at.x * T + T / 2;
  const y = at.y * T - T;
  const far = T * 12;
  const dusk = ctx.createRadialGradient(x, y, T * 2, x, y, far);
  dusk.addColorStop(0, `rgba(28,12,20,${0.5 * (1 - open)})`);
  dusk.addColorStop(0.32, `rgba(28,12,20,${0.5 - 0.38 * open})`);
  dusk.addColorStop(1, 'rgba(28,12,20,0.6)');
  ctx.fillStyle = dusk;
  ctx.fillRect(-far, -far, map.width * T + far * 2, map.height * T + far * 2);
}
