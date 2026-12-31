/**
 * Turns semantic game events into everything a player actually notices: a
 * sound, a buzz, particles, the held-up find, a card, a caption, a chapter
 * title. Keeps the pure engine free of all of it.
 */
import { useEffect } from 'react';
import { dispatch, game, onGameEvent } from '@/core/game';
import { hushCaption, pushCard, say as show, setScene, showChapter, showDream } from '@/core/ui';
import type { GameEvent } from '@/game/types';
import { step } from '@/game/types';
import { audio } from '@/engine/audio';
import { haptics } from '@/engine/haptics';
import { getItem, SHINY_IDS } from '@/content/items';
import { MAPS } from '@/content/maps';
import { fx } from '@/render/fx';
import { PALETTES } from '@/render/palette';
import { startHop } from '@/render/motion';
import { DAD_SPOT, REUNION } from '@/render/reunion';
import { stage } from '@/render/stage';
import { HOP_MS, lockFor } from './controls';
import { startEcho } from '@/render/echo';
import { ECHO_FLAG } from '@/game/interact';

/** How long CK's answer has the room to itself before the ending comes up. */
export const CREDITS_AFTER_MS = 3000;

const JUST_DIRT = ['Just dirt.', 'Dirt. Very nice dirt. Still just dirt.', 'Nothing but earth and one surprised worm.', 'Just dirt. The collar was quiet here, to be fair.'];
const MISSES = [
  'THWIP-THWIP-THWIP! Darts hiss past behind CK. Too slow, temple.',
  'THWIP! A volley of darts, right where CK was half a second ago.',
  'Darts rattle off the far wall. CK does not look back. CK is too cool to look back.',
];

/** The boulder's rolling rumble, while it rolls. */
function rolling(): void {
  const beat = () => {
    const s = game.get();
    if (!s.timed?.rollers.length) return;
    audio.roll();
    fx.rumble();
    setTimeout(beat, 210);
  };
  setTimeout(beat, 1200);
}

function findHeadline(itemId: string): { headline: string; detail?: string } {
  const item = getItem(itemId);
  const inv = game.get().inventory;
  switch (item?.kind) {
    case 'shiny': {
      const n = SHINY_IDS.filter((id) => inv.includes(id)).length;
      return { headline: 'Ooh, shiny!', detail: `${n} of ${SHINY_IDS.length} shinies` };
    }
    case 'fragment':
      return { headline: 'A fragment!', detail: 'Part of something bigger.' };
    case 'relic':
      return { headline: 'A relic!' };
    case 'artifact':
      return { headline: 'It fits together!' };
    default:
      return { headline: 'Found something!' };
  }
}

/** Dad heads out for a bit. Two steps, a door, and it's just CK and the quiet. */
function dadLeaves(): void {
  audio.doorOpen();
  // The same tune CK will know him by, coming back.
  audio.whistle(1, 0.7);
  stage.walk({
    sprite: 'dad',
    path: [
      { x: 7, y: 9 },
      { x: 7, y: 10 },
      { x: 7, y: 11 },
    ],
    secondsPerTile: 0.5,
    leaves: true,
    onStep: () => audio.step('home'),
    onArrive: () => {
      audio.doorShut();
      setTimeout(() => fx.bubble('…', 1.8), 500);
    },
  });
}

/**
 * CK in its own bed, a whistle outside, and then the front door. Nobody says
 * a word until it has all been said.
 */
function reunite(): void {
  setScene(true);
  const steps = (gaps: number[]) => gaps.forEach((ms) => setTimeout(() => audio.step('home'), ms));
  stage.startReunion({
    whistle: () => audio.whistle(0.5),
    door: () => {
      audio.keys();
      setTimeout(() => audio.doorOpen(), 160);
    },
    enter: () => steps([120, 400, 680]),
    rise: () => audio.mrrp(),
    run: () => steps([0, 110, 220, 330, 440, 550]),
    contact: () => {
      audio.embrace();
      haptics.reveal();
      fx.dust({ x: DAD_SPOT.x, y: DAD_SPOT.y + 0.3 });
      // The house has its tune back.
      audio.music('home');
    },
    circle: () => audio.mrrp(),
    lie: () => audio.purr(REUNION.speak - REUNION.lie + 1),
    speak: () => dispatch({ type: 'interact' }),
  });
}

/** Home, with the front door not yet opened: true again if the page was closed halfway through. */
function awaitingDad(): boolean {
  const s = game.get();
  const ahead = step(s.player.pos, s.player.facing);
  return s.mapId === 'home' && !!s.flags.napTaken && !s.flags.gameComplete && !s.dialogue && ahead.x === DAD_SPOT.x && ahead.y === DAD_SPOT.y;
}

export function resumeReunion(): void {
  if (!awaitingDad()) return;
  audio.music(null);
  reunite();
}

/** CK dreams the trail home. The scene is set behind the dream, and starts when it lifts. */
function dreamHome(): void {
  const found = game.get().inventory.filter((id) => SHINY_IDS.includes(id));
  // The dream's music goes with the dream. What is left is a quiet house.
  void showDream(found).then(() => audio.music(null));
  reunite();
}

export function useGameEvents(): void {
  useEffect(() => {
    const ahead = () => {
      const s = game.get();
      return step(s.player.pos, s.player.facing);
    };
    const soil = () => PALETTES[MAPS[game.get().mapId]!.region].diggable;

    const found = (itemId: string, big = false) => {
      const item = getItem(itemId);
      fx.squash(0.9, 1.14, 0.25);
      fx.hold(item?.sprite ?? 'coin', 1.3);
      fx.sparkle(game.get().player.pos, big);
      if (item?.kind === 'shiny') audio.shiny();
      else audio.fanfare(big || item?.kind === 'relic');
      haptics.reveal();
      pushCard({ kind: 'find', itemId, ...findHeadline(itemId) });
    };

    const handle = (event: GameEvent) => {
      switch (event.type) {
        case 'bump':
          audio.bump();
          fx.squash(0.92, 1.06, 0.12);
          break;
        case 'push':
          audio.push();
          fx.dust(ahead());
          haptics.tap();
          break;
        case 'transition': {
          hushCaption();
          stage.clear();
          fx.iris();
          const map = MAPS[event.toMap]!;
          audio.music(map.region);
          if (event.firstVisit && !map.chapter) fx.banner(map.name);
          if (event.fall) {
            audio.fall();
            fx.hurt();
            haptics.danger();
            show(event.fall, 4200);
          } else {
            audio.ui();
          }
          if (event.firstVisit && map.chapter) showChapter(map.chapter);
          break;
        }
        case 'warp': {
          hushCaption();
          stage.clear();
          dreamHome();
          break;
        }
        case 'dig-empty':
          audio.dig();
          fx.dig(ahead(), soil());
          show(JUST_DIRT[Math.floor(Math.random() * JUST_DIRT.length)]!, 1500);
          break;
        case 'dig-junk':
          audio.dig();
          audio.clunk();
          fx.dig(ahead(), soil());
          fx.bubble('…', 1.4);
          show(event.line, Math.min(5200, 1800 + event.line.length * 30));
          break;
        case 'dig-old':
          audio.digHard();
          fx.bubble('?', 1.2);
          show('Somebody already dug here. A long, long time ago. Nothing left.', 2200);
          break;
        case 'dig-hard':
          audio.digHard();
          show('Too hard for paws here. CK needs soft ground.', 1800);
          break;
        case 'jump': {
          audio.hop();
          startHop(event.from, event.to, HOP_MS / 1000);
          lockFor(HOP_MS - 40);
          fx.squash(0.86, 1.16, 0.12);
          setTimeout(() => {
            audio.land();
            fx.dust(event.to);
            fx.squash(1.24, 0.78, 0.2);
          }, HOP_MS - 30);
          break;
        }
        case 'jump-blocked': {
          const p = game.get().player.pos;
          audio.hop();
          startHop(p, p, 0.2, 0.35);
          break;
        }
        case 'curio':
          audio.curio(event.bubble);
          fx.bubble(event.bubble, event.line ? 2.2 : 1.4);
          if (event.line) show(event.line, Math.min(5200, 1800 + event.line.length * 30));
          break;
        case 'sniff':
          audio.sniff();
          fx.bubble('…', 1);
          break;
        case 'kick':
          audio.push();
          if (event.to) fx.dust(event.to);
          if (!event.to) show('The pebble skitters away and drops into the dark. …plink.', 2200);
          break;
        case 'trap-armed': {
          audio.click();
          haptics.contact();
          fx.click(event.at);
          if (event.trapType === 'fallingRock') {
            audio.trickle();
            fx.bubble('!', 0.9);
          } else {
            fx.bubble('!', 0.7);
          }
          break;
        }
        case 'trap-fire':
          if (event.trapType === 'dart') {
            audio.dart();
            fx.volley(event.from, event.lane);
          } else if (event.trapType === 'fallingRock') {
            audio.rock();
            fx.rock(event.lane[0] ?? event.from);
          }
          break;
        case 'trap-miss':
          if (event.trapType === 'dart') {
            audio.whoosh();
            show(MISSES[Math.floor(Math.random() * MISSES.length)]!, 2200);
          } else {
            show('CRUNCH. A stone lands right where CK was standing. Nope. Not today.', 2400);
          }
          break;
        case 'crumble-start':
          audio.creak();
          break;
        case 'crumble':
          audio.crumble();
          fx.crumble(event.at);
          break;
        case 'fall':
          audio.fall();
          haptics.danger();
          setTimeout(() => {
            audio.hurt();
            fx.hurt();
          }, 250);
          show('The stone drops away, and CK with it! CK scrabbles back up, very dusty and quite annoyed.', 3200);
          break;
        case 'roller-start':
          audio.rumble();
          fx.rumble();
          haptics.danger();
          show('The floor shudders. Somewhere in the walls, something very large has just come loose…', 3000);
          rolling();
          break;
        case 'roller-hit':
          fx.hitStop(140);
          fx.squash(1.6, 0.4, 0.5);
          audio.splat();
          fx.hurt();
          haptics.danger();
          show('SPLAT. CK is flattened like a pancake, then pops back into shape, deeply offended.', 3000);
          break;
        case 'roller-stop':
          audio.crash();
          fx.crash(event.at);
          haptics.reveal();
          show('BOOM. The boulder goes straight through the cracked wall, and there\'s something behind it.', 3400);
          break;
        case 'reveal':
          audio.dig();
          fx.dig(ahead(), soil());
          found(event.itemId);
          break;
        case 'pickup':
          found(event.itemId);
          break;
        case 'knock':
          if (event.itemId) found(event.itemId);
          break;
        case 'heal':
          audio.heal();
          fx.hearts(game.get().player.pos);
          haptics.tap();
          show('Crunch! A fish treat. ♥', 1800);
          break;
        case 'assemble':
          fx.goldFlash();
          fx.sparkle(game.get().player.pos, true);
          setTimeout(() => audio.fanfare(true), 300);
          haptics.reveal();
          pushCard({ kind: 'find', itemId: event.artifactId, ...findHeadline(event.artifactId) });
          break;
        case 'clue':
          audio.clue();
          haptics.tap();
          pushCard({ kind: 'note', clueId: event.clueId });
          break;
        case 'secret':
          audio.secret();
          fx.secret(game.get().player.pos);
          haptics.reveal();
          show('◆ A secret nook!', 2200);
          break;
        case 'switch-on':
          audio.doorOpen();
          haptics.tap();
          show('Something heavy clicks into place, somewhere nearby…');
          break;
        case 'already-done':
          audio.ui();
          break;
        case 'door-locked':
        case 'exit-locked':
          audio.doorLocked();
          show(event.message, 3600);
          break;
        case 'door-open':
          audio.doorOpen();
          fx.dust(ahead());
          haptics.contact();
          show('The door grinds open.');
          break;
        case 'trap-hit':
          if (event.trapType === 'dart') {
            // A delayed volley is already drawn by trap-fire; an instant plate still needs its streak.
            fx.dart(event.from, event.at);
          } else if (event.trapType === 'spikes') {
            audio.spikes();
          }
          fx.hitStop(110);
          setTimeout(() => {
            audio.hurt();
            fx.hurt();
          }, 90);
          haptics.danger();
          show(
            event.trapType === 'dart'
              ? "Thwip! A dart clips CK's tail! CK stood still a moment too long."
              : event.trapType === 'spikes'
                ? 'SHNK! The floor bites. CK leaps back, fur on end.'
                : 'Bonk! A stone drops from the ceiling!',
          );
          break;
        case 'knockout':
          show('CK scampers back to safety, a little dizzy.');
          break;
        case 'talk-start':
          audio.talk();
          break;
        case 'talk-end':
          if (event.flag === ECHO_FLAG) {
            show('CK has a new trick: Mew. Somewhere dark, Paw at nothing and listen to what comes back.', 6000);
          } else if (event.flag === 'dadLeft') {
            dadLeaves();
          } else if (event.flag === 'gameComplete') {
            // "Did you miss me?" CK has only the one answer.
            setScene(true);
            stage.answer();
            setTimeout(() => {
              stage.endReunion();
              setScene(false);
            }, CREDITS_AFTER_MS + 1200);
            fx.bubble('♥', 2.4);
            fx.hearts(game.get().player.pos);
            audio.purr(3);
          }
          break;
        case 'echo': {
          const s = game.get();
          audio.mew();
          fx.bubble('♪', 0.9);
          fx.squash(0.92, 1.1, 0.16);
          startEcho(MAPS[s.mapId]!, s);
          break;
        }
        case 'settle':
          audio.settle();
          fx.rumble();
          break;
        case 'flavor':
          audio.ui();
          show(event.line, Math.min(6000, 1800 + event.line.length * 35));
          break;
        default:
          break;
      }
    };

    return onGameEvent(handle);
  }, []);
}
