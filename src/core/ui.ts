/**
 * Presentation-only overlay state: the find card, the note card, chapter
 * title cards, the caption line and CK's one dream. Kept apart from GameState on
 * purpose — none of it is saved, and the engine never knows it exists.
 */
import { Store } from './store';

export type Card =
  | { kind: 'find'; itemId: string; headline: string; detail?: string }
  | { kind: 'note'; clueId: string };

export interface UiState {
  cards: Card[];
  chapter: { number: string; title: string; key: number } | null;
  /** The shinies CK dreams its way home along, in the order CK found them. */
  dream: string[] | null;
  /** The line of narration under the picture. */
  caption: string | null;
  /** Something is being acted out: the controls step aside, and do nothing, so there is only the picture. */
  scene: boolean;
}

export const ui = new Store<UiState>({ cards: [], chapter: null, dream: null, caption: null, scene: false });

export function pushCard(card: Card): void {
  ui.set({ ...ui.get(), cards: [...ui.get().cards, card] });
}

export function dismissCard(): void {
  ui.set({ ...ui.get(), cards: ui.get().cards.slice(1) });
}

/** Whether a modal overlay is up — movement input is ignored while it is. */
export function isBlocking(): boolean {
  const s = ui.get();
  return s.cards.length > 0 || s.dream !== null;
}

let chapterTimer: ReturnType<typeof setTimeout> | null = null;
export function showChapter(chapter: { number: string; title: string }): void {
  ui.set({ ...ui.get(), chapter: { ...chapter, key: Date.now() } });
  if (chapterTimer) clearTimeout(chapterTimer);
  chapterTimer = setTimeout(() => ui.set({ ...ui.get(), chapter: null }), 3600);
}

let captionTimer: ReturnType<typeof setTimeout> | null = null;
export function say(text: string, ms = 2800): void {
  ui.set({ ...ui.get(), caption: text });
  if (captionTimer) clearTimeout(captionTimer);
  captionTimer = setTimeout(hushCaption, ms);
}

/** What was being said belongs to where it was said. */
export function hushCaption(): void {
  if (captionTimer) clearTimeout(captionTimer);
  captionTimer = null;
  if (ui.get().caption !== null) ui.set({ ...ui.get(), caption: null });
}

let wake: (() => void) | null = null;
/** Plays the dream over the picture; resolves once CK is home. */
export function showDream(shinies: string[]): Promise<void> {
  ui.set({ ...ui.get(), dream: shinies });
  return new Promise((resolve) => {
    wake = resolve;
  });
}

export function endDream(): void {
  if (!ui.get().dream) return;
  ui.set({ ...ui.get(), dream: null });
  wake?.();
  wake = null;
}

export function setScene(on: boolean): void {
  if (ui.get().scene !== on) ui.set({ ...ui.get(), scene: on });
}
