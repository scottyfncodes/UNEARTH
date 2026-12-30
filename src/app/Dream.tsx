import { useEffect, useRef, useState } from 'react';
import { endDream } from '@/core/ui';
import { getItem } from '@/content/items';
import { audio } from '@/engine/audio';
import { createDream, drawDream } from '@/render/dream';
import { useUi } from './Overlays';

/** One art pixel of the mural, in CSS pixels. */
const SCALE = 3;
const FADE_MS = 500;

/**
 * The keepers' last mural, painted before CK was born: a small cat, alone,
 * following a trail of shiny things all the way home. CK falls asleep in the
 * Hollow and walks it, past everything it really found, in the order it
 * found it. A tap wakes CK early.
 */
export function Dream() {
  const { dream } = useUi();
  if (!dream) return null;
  return <DreamMural shinies={dream} />;
}

function DreamMural({ shinies }: { shinies: string[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [waking, setWaking] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return endDream();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    canvas.width = Math.ceil(canvas.clientWidth / SCALE);
    canvas.height = Math.ceil(canvas.clientHeight / SCALE);
    const scene = createDream(
      shinies.map((id) => getItem(id)?.sprite ?? 'coin'),
      canvas.width,
      canvas.height,
    );
    if (still) {
      drawDream(ctx, scene, scene.arrives - 0.01);
      const timer = setTimeout(() => setWaking(true), 3000);
      return () => clearTimeout(timer);
    }
    let raf = 0;
    let played = 0;
    let t = 0;
    let last = performance.now();
    const frame = (now: number) => {
      // Real time, but never a jump: a call mid-dream picks up where it left off.
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      drawDream(ctx, scene, t);
      while (played < scene.shinies.length && scene.shinies[played]!.at <= t) audio.dreamNote(played++);
      if (t >= scene.ends) return setWaking(true);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [shinies]);

  useEffect(() => {
    if (!waking) return;
    const timer = setTimeout(endDream, FADE_MS);
    return () => clearTimeout(timer);
  }, [waking]);

  return (
    <button className={`dream ${waking ? 'dream--waking' : ''}`} onClick={() => setWaking(true)} aria-label="Wake up" data-testid="dream">
      <canvas ref={canvasRef} role="img" aria-label="CK dreams: a small painted cat, following a trail of shiny things all the way home" />
    </button>
  );
}
