import { describe, expect, it } from 'vitest';
import { tileSizeFor } from '@/render/draw';

describe('how much of a room you can see', () => {
  it('keeps nine to eleven tiles across on phones', () => {
    for (const box of [{ width: 390, height: 392 }, { width: 390, height: 572 }, { width: 430, height: 640 }]) {
      for (const rows of [12, 16]) {
        const across = box.width / tileSizeFor(box, rows);
        expect(across).toBeGreaterThanOrEqual(8.99);
        expect(across).toBeLessThanOrEqual(11.01);
      }
    }
  });

  it('never shows fewer than nine rows, however wide the window', () => {
    for (const box of [{ width: 1280, height: 445 }, { width: 1920, height: 805 }, { width: 844, height: 300 }]) {
      expect(box.height / tileSizeFor(box, 12)).toBeGreaterThanOrEqual(8.99);
    }
  });
});
