import type { Entity, GameMap, GameState } from '@/game/types';
import { isDoorOpen, mapStateOf, terrainAt } from '@/game/world';
import { getItem, SHINY_IDS } from '@/content/items';
import { TILE_SIZE } from './constants';
import { drawNpc } from './ck';
import { blit } from './pixel';
import { hollowSprite, itemSprite, propSprite } from './sprites';

const T = TILE_SIZE;

function shadow(ctx: CanvasRenderingContext2D, px: number, py: number, w = 0.34): void {
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(px + T / 2, py + T * 0.86, T * w, T * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawDoor(ctx: CanvasRenderingContext2D, entity: Extract<Entity, { kind: 'door' }>, px: number, py: number, open: boolean): void {
  if (entity.look === 'crackedWall') {
    if (open) {
      // Smashed through: a ragged hole and a spill of broken stone.
      ctx.fillStyle = '#1b1e22';
      ctx.fillRect(px + T * 0.1, py + T * 0.05, T * 0.8, T * 0.9);
      ctx.fillStyle = '#5f5c51';
      for (const [dx, dy, r] of [[0.15, 0.85, 0.12], [0.5, 0.9, 0.1], [0.82, 0.8, 0.13]] as const) {
        ctx.beginPath();
        ctx.arc(px + T * dx, py + T * dy, T * r, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // Indistinguishable from the wall around it — except for one long crack.
    ctx.fillStyle = '#33383f';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = '#454c55';
    ctx.fillRect(px, py, T, T * 0.3);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    for (const ry of [0.45, 0.65, 0.85]) ctx.fillRect(px, py + T * ry, T, 2);
    ctx.strokeStyle = '#111317';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + T * 0.55, py);
    ctx.lineTo(px + T * 0.42, py + T * 0.35);
    ctx.lineTo(px + T * 0.6, py + T * 0.55);
    ctx.lineTo(px + T * 0.45, py + T);
    ctx.stroke();
    return;
  }
  if (open) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(px + T * 0.12, py, T * 0.76, T);
    return;
  }
  if (entity.requiresArtifact === 'moon_seal') {
    // A round stone door with a moon-shaped socket.
    ctx.fillStyle = '#3a4252';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = '#6a7488';
    ctx.beginPath();
    ctx.arc(px + T / 2, py + T / 2, T * 0.46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1f2a';
    ctx.beginPath();
    ctx.arc(px + T / 2, py + T / 2, T * 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9aa8bf';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px + T / 2, py + T / 2, T * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }
  if (entity.opensWhenBlocksOn) {
    // A plain, heavy stone slab.
    ctx.fillStyle = '#2a303c';
    ctx.fillRect(px, py, T, T);
    ctx.fillStyle = '#4a5262';
    ctx.fillRect(px + 3, py + 2, T - 6, T - 4);
    ctx.fillStyle = '#2a303c';
    for (let i = 1; i < 4; i++) ctx.fillRect(px + 3, py + (i * T) / 4, T - 6, 2);
    return;
  }
  // A bronze-banded wooden door.
  ctx.fillStyle = '#4a3618';
  ctx.fillRect(px + T * 0.06, py, T * 0.88, T);
  ctx.fillStyle = '#8a6a35';
  ctx.fillRect(px + T * 0.12, py + 2, T * 0.76, T - 2);
  ctx.fillStyle = '#c98a3f';
  ctx.fillRect(px + T * 0.12, py + T * 0.25, T * 0.76, 3);
  ctx.fillRect(px + T * 0.12, py + T * 0.7, T * 0.76, 3);
  ctx.fillStyle = '#1a140e';
  ctx.fillRect(px + T * 0.46, py + T * 0.44, 4, 7);
}

/** Everything CK carried home, heaped beside the bed the way a cat would leave it. */
function drawHoard(ctx: CanvasRenderingContext2D, state: GameState, px: number, py: number, time: number): void {
  const found = state.inventory.filter((id) => SHINY_IDS.includes(id));
  if (!found.length) return;
  const size = T * 0.56;
  shadow(ctx, px, py, 0.2 + Math.min(0.5, found.length * 0.05));
  found.forEach((id, i) => {
    const { x, y } = heapSpot(i, found.length);
    blit(ctx, itemSprite(getItem(id)!.sprite), px + T / 2 + x * T - size / 2, py + T * 0.95 - size + y * T, size);
  });
  // One of them catches the window, then another.
  const at = heapSpot(Math.floor(time / 1.6) * 5 % found.length, found.length);
  const s = Math.sin(Math.min(1, (time % 1.6) / 0.4) * Math.PI) * 5;
  ctx.fillStyle = 'rgba(255,252,235,0.95)';
  ctx.fillRect(px + T / 2 + at.x * T - s / 2, py + T * 0.7 + at.y * T, s, 1.5);
  ctx.fillRect(px + T / 2 + at.x * T - 0.75, py + T * 0.7 + at.y * T - s / 2 + 0.75, 1.5, s);
}

/** Where the i-th thing in a heap of n sits, in tiles from the middle of its foot: wide rows first, then narrower. */
export function heapSpot(i: number, n: number): { x: number; y: number } {
  let width = Math.max(1, Math.ceil((Math.sqrt(8 * n + 1) - 1) / 2));
  let row = 0;
  let at = i;
  // Back to front: the top of the heap is drawn first, tucked behind the row below.
  while (at >= width && width > 1) {
    at -= width;
    width--;
    row++;
  }
  return { x: (at - (width - 1) / 2) * 0.3, y: -row * 0.24 };
}

export function drawEntity(ctx: CanvasRenderingContext2D, map: GameMap, entity: Entity, x: number, y: number, state: GameState, time: number): void {
  const px = x * T;
  const py = y * T;

  switch (entity.kind) {
    case 'npc': {
      shadow(ctx, px, py, entity.sprite === 'bat' ? 0.2 : 0.34);
      drawNpc(ctx, entity.sprite, px, py, T, time);
      break;
    }
    case 'item': {
      const def = getItem(entity.itemId);
      const bob = Math.sin(time * 3 + x + y) * T * 0.06;
      shadow(ctx, px, py, 0.22);
      blit(ctx, itemSprite(def?.sprite ?? 'coin'), px + T * 0.12, py + T * 0.06 + bob, T * 0.76);
      // A periodic glint so things on the floor catch the eye.
      const glint = (time * 0.7 + (x * 7 + y * 13) * 0.1) % 2.4;
      if (glint < 0.25) {
        const s = Math.sin((glint / 0.25) * Math.PI) * 4;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(px + T * 0.7 - s / 2, py + T * 0.2, s, 1.5);
        ctx.fillRect(px + T * 0.7 - 0.75, py + T * 0.2 - s / 2, 1.5, s);
      }
      break;
    }
    case 'door':
      drawDoor(ctx, entity, px, py, isDoorOpen(entity, state, map));
      break;
    case 'switch': {
      const on = !!state.flags[entity.setsFlag];
      ctx.fillStyle = '#3a3f45';
      ctx.fillRect(px + T * 0.28, py + T * 0.6, T * 0.44, T * 0.3);
      ctx.strokeStyle = '#8a8e98';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px + T / 2, py + T * 0.68);
      ctx.lineTo(px + T * (on ? 0.72 : 0.28), py + T * 0.2);
      ctx.stroke();
      ctx.fillStyle = on ? '#7fbf6a' : '#c0392b';
      ctx.beginPath();
      ctx.arc(px + T * (on ? 0.72 : 0.28), py + T * 0.2, T * 0.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'block': {
      const sunk = terrainAt(map, { x, y }) === 'hazard';
      if (sunk) {
        // Wedged into the pit: a flush stone bridge.
        ctx.fillStyle = '#6a6250';
        ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
        ctx.fillStyle = '#8a8068';
        ctx.fillRect(px + 3, py + 3, T - 6, 3);
        break;
      }
      shadow(ctx, px, py, 0.42);
      ctx.fillStyle = '#5c5444';
      ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
      ctx.fillStyle = '#8a7e62';
      ctx.fillRect(px + 2, py + 2, T - 4, T * 0.62);
      ctx.fillStyle = '#a89a7a';
      ctx.fillRect(px + 4, py + 4, T - 8, 3);
      // The keepers' eared circle, carved into every block.
      ctx.strokeStyle = '#5c5444';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px + T / 2, py + T * 0.38, T * 0.13, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'trap': {
      if (entity.trapType === 'dart') {
        // Small dark holes in the stonework — there if you look, easy to miss if you don't.
        ctx.fillStyle = 'rgba(18,12,8,0.75)';
        const vertical = terrainAt(map, { x: x - 1, y }) !== 'wall' || terrainAt(map, { x: x + 1, y }) !== 'wall';
        for (let i = 0; i < 3; i++) {
          if (vertical) ctx.fillRect(px + T * 0.45, py + T * 0.25 + i * T * 0.2, 2, 2);
          else ctx.fillRect(px + T * 0.3 + i * T * 0.16, py + T * 0.5, 2, 2);
        }
      } else if (entity.triggerPlate) {
        // Legacy plate rock: pebbles on the floor under a cracked ceiling stone.
        ctx.fillStyle = 'rgba(160,170,190,0.55)';
        for (const [dx, dy] of [
          [0.25, 0.3],
          [0.7, 0.25],
          [0.55, 0.72],
        ] as const) {
          ctx.fillRect(px + T * dx, py + T * dy, 3, 2);
        }
      }
      break;
    }
    case 'clueNote': {
      const read = state.clues.includes(entity.clueId);
      const flutter = read ? 0 : Math.sin(time * 2.4 + x) * 1.2;
      shadow(ctx, px, py, 0.24);
      ctx.fillStyle = read ? '#c9c2b0' : '#f4eedc';
      ctx.fillRect(px + T * 0.26, py + T * 0.24 + flutter, T * 0.48, T * 0.56);
      ctx.fillStyle = '#8a8062';
      for (let i = 0; i < 3; i++) ctx.fillRect(px + T * 0.32, py + T * (0.34 + i * 0.13) + flutter, T * 0.36, 2);
      if (!read) {
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(px + T * 0.62, py + T * 0.2 + flutter, 4, 4);
      }
      break;
    }
    case 'decoration': {
      if (entity.spriteId === 'hoard') {
        drawHoard(ctx, state, px, py, time);
        break;
      }
      if (entity.spriteId === 'hollow') {
        // Half as big again as a tile: the one shape in the room everything else is arranged round.
        blit(ctx, hollowSprite(), px - T / 4, py - T / 4, T * 1.5);
        break;
      }
      const used = !!mapStateOf(state, map.id).usedDecorations[entity.id];
      let alt = used;
      if (entity.spriteId === 'brazier') alt = state.inventory.includes('idol_sunstone');
      if (!entity.walkable && entity.spriteId !== 'rug') shadow(ctx, px, py, 0.4);
      blit(ctx, propSprite(entity.spriteId, alt), px, py, T);
      if (entity.spriteId === 'brazier' && alt) {
        const f = Math.sin(time * 14 + x) * 1.5;
        ctx.fillStyle = 'rgba(255,200,90,0.9)';
        ctx.fillRect(px + T * 0.44, py + T * 0.12 + f, 3, 4);
      }
      break;
    }
  }
}
