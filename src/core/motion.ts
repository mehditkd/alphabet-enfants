// Motion rules for the whole app (A09b, « comme Duolingo »): how far and how fast things press,
// appear, slide and react. Pure TypeScript so the timings can be tested and kept short; the
// components in src/components/ only turn these numbers into Reanimated animations.
// "Réduire les animations" (system setting) collapses every duration and distance to zero:
// the screen still changes, instantly, and nothing moves on its own.

/** Durations in ms. Short on purpose: a child must never wait for an animation. */
export const MOTION = {
  /** Face of a button/card going down onto its edge. */
  pressDown: 60,
  /** Coming back up (spring, see PRESS_SPRING). */
  pressUp: 140,
  /** A new exercise sliding in. */
  stepIn: 240,
  /** The finished exercise sliding out after "Continuer". */
  stepOut: 130,
  /** First answer card appears after this delay… */
  cardsStart: 110,
  /** …and each next card this much later. */
  cardsStagger: 70,
  /** A card popping in. */
  cardIn: 220,
  /** Right answer bounce (up then settle). */
  bounce: 160,
  /** One swing of the soft "not yet" shake. */
  shakeSwing: 70,
  /** A sheet (quit, result) rising from below. */
  sheetIn: 260,
  /** Spark at the end of the progress bar. */
  spark: 520,
} as const;

/** Spring used when a pressed face comes back up: quick, with a tiny overshoot. */
export const PRESS_SPRING = { damping: 14, stiffness: 420, mass: 0.6 } as const;
/** Spring used for "pop" appearances (cards, badges). */
export const POP_SPRING = { damping: 11, stiffness: 260, mass: 0.7 } as const;

/** Bounce of the right answer: scale reached at the top of the bounce. */
export const BOUNCE_SCALE = 1.12;
/** Lift (dp) of the right answer at the top of the bounce. */
export const BOUNCE_LIFT = 8;
/** Scale a card starts from when it appears. */
export const CARD_START_SCALE = 0.6;

/** Duration once "réduire les animations" is taken into account. */
export function duration(ms: number, reduceMotion: boolean): number {
  return reduceMotion ? 0 : Math.max(0, ms);
}

/**
 * How far down the face of a pressable goes: all the way onto its edge when pressed
 * (that is the 3D press), nothing otherwise. Disabled things never sink.
 */
export function pressOffset(pressed: boolean, edge: number, disabled = false): number {
  return pressed && !disabled ? Math.max(0, edge) : 0;
}

/**
 * Delay before the card at `index` pops in, so the cards of an exercise appear one after the
 * other in reading order. Capped so that even 4 cards are all there in well under half a second.
 */
export function cardDelay(index: number, reduceMotion = false): number {
  if (reduceMotion) return 0;
  const i = Math.max(0, Math.floor(index));
  return Math.min(MOTION.cardsStart + i * MOTION.cardsStagger, MOTION.cardsStart + 3 * MOTION.cardsStagger);
}

/** When every card of an exercise with `count` choices is fully visible (ms after the step appears). */
export function cardsSettledAt(count: number, reduceMotion = false): number {
  if (count <= 0 || reduceMotion) return 0;
  return cardDelay(count - 1) + MOTION.cardIn;
}

/** Time left to the pop spring to settle (its small overshoot) after `MOTION.cardIn`. */
export const CARD_SETTLE = 260;

/**
 * A67: when the entrance of the card at `index` is over for good (ms after it appears). From
 * then on the card no longer depends on the entrance animation at all: it is drawn fully there
 * even if the animation never ran (paused frames in a hidden tab or preview, a cancelled
 * animation) or if the first frame of the entrance is applied again by the renderer (web).
 */
export function cardEntranceEndsAt(index: number, reduceMotion = false): number {
  if (reduceMotion) return 0;
  return cardDelay(index) + MOTION.cardIn + CARD_SETTLE;
}

/**
 * A67: a card the child has already touched (any state but idle) is always fully there: its
 * entrance ends at once instead of waiting for the animation.
 */
export function entranceCutShort(state: string): boolean {
  return state !== 'idle';
}

/**
 * Distance (dp) an exercise slides when it comes in or goes out: a fraction of the screen,
 * enough to read as "next" without crossing the whole screen (which would feel slow).
 */
export function slideDistance(screenWidth: number, reduceMotion = false): number {
  if (reduceMotion || !(screenWidth > 0)) return 0;
  return Math.round(Math.min(screenWidth * 0.35, 180));
}

/**
 * Horizontal offsets of the soft "not yet" shake: three small swings that fade out
 * (never an angry shake). Empty when animations are reduced.
 */
export function shakeOffsets(reduceMotion = false, amplitude = 7): number[] {
  if (reduceMotion) return [];
  const a = Math.abs(amplitude);
  return [-a, a, -a * 0.6, a * 0.35, 0].map((v) => Math.round(v * 10) / 10);
}

/**
 * Lets an action happen once per key — e.g. one answer per exercise attempt, one "Continuer"
 * per result — so a very fast double tap by a small child does not answer (or advance) twice
 * before the screen has re-rendered.
 */
export function createOnceGate() {
  let last: string | undefined;
  return {
    /** True the first time for this key, false for any repeat of the same key. */
    enter(key: string): boolean {
      if (key === last) return false;
      last = key;
      return true;
    },
    /** Forget the last key (e.g. when the lesson restarts). */
    reset() {
      last = undefined;
    },
  };
}

type TimerApi<H> = { set: (fn: () => void, ms: number) => H; clear: (h: H) => void };

/**
 * A group of pending timeouts that can all be cancelled at once — e.g. the right answer said
 * after a mistake must not be spoken once the child has already touched "Continuer".
 */
export function createTimerBag<H = ReturnType<typeof setTimeout>>(api?: TimerApi<H>) {
  const t: TimerApi<H> = api ?? {
    set: (fn, ms) => setTimeout(fn, ms) as unknown as H,
    clear: (h) => clearTimeout(h as unknown as ReturnType<typeof setTimeout>),
  };
  const pending = new Set<H>();
  return {
    after(ms: number, fn: () => void): H {
      const h = t.set(() => {
        pending.delete(h);
        fn();
      }, ms);
      pending.add(h);
      return h;
    },
    cancelAll() {
      for (const h of pending) t.clear(h);
      pending.clear();
    },
    get size() {
      return pending.size;
    },
  };
}
