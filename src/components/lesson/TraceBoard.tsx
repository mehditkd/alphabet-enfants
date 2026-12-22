import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import type { Level } from '../../core/curriculum';
import { form as formOf, getLetter } from '../../core/letters';
import { fittedBaseline, isDot } from '../../core/strokes';
import type { Point, Stroke, Template } from '../../core/trace';
import {
  addPoint,
  demoDone,
  demoDuration,
  partialStroke,
  startArrow,
  startTrace,
  strokeCount,
  submitStroke,
  svgPath,
  tracedAlone,
  type TraceState,
} from '../../core/tracing';
import { fr } from '../../i18n/fr';
import { gentleHaptic, successHaptic, tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { SpeakerButton } from '../SpeakerButton';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText } from '../Typography';

type Props = {
  letterId: string;
  /** A40a: which form to write (joined forms come from the A13b templates). */
  form?: Template['form'];
  level: Level;
  /** Side of the square writing area (dp). */
  side: number;
  haptics: boolean;
  speaking: boolean;
  invite: boolean;
  onSpeaker: () => void;
  /** The whole letter is written. `alone` = without Nour's demonstration. */
  onDone: (alone: boolean) => void;
  /** A16 tutorial: Nour's light presses on the start point and slides along the stroke. */
  guided?: boolean;
  /** A64 « écrire de mémoire » (Grands): no road and no dotted guide, only the start point. */
  fromMemory?: boolean;
};

const t = fr.tracing;

// Sizes as fractions of the writing area.
const LANE = 0.13; // the pale road the finger follows
const INK = 0.06; // the child's ink and the neat strokes
const GUIDE_DOT = 0.024; // dots of the dotted guide
const GUIDE_GAP = 0.045;
const START = 0.05; // the start point
const BORDER = 3;
// A16 tutorial guide: press on the start point, slide along the stroke, rest (ms).
const GUIDE_PRESS = 550;
const GUIDE_REST = 700;

/** A clock (ms) that runs while `active`, about 30 times a second (small SVG redraws only). */
function useClock(active: boolean): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!active) {
      setNow(0);
      return;
    }
    let raf = 0;
    let last = 0;
    const start = Date.now();
    const loop = () => {
      const elapsed = Date.now() - start;
      if (elapsed - last >= 33) {
        last = elapsed;
        setNow(elapsed);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [active]);
  return now;
}

/** Direction (radians) at the end of a partial stroke, for the moving arrow. */
function headingAt(s: Stroke, fallback: number): number {
  if (s.length < 2) return fallback;
  const a = s[Math.max(0, s.length - 3)];
  const b = s[s.length - 1];
  return Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-4 ? fallback : Math.atan2(b[1] - a[1], b[0] - a[0]);
}

/** A small arrow head pointing along `angle`, centred on (x, y). */
function arrowPath(x: number, y: number, angle: number, r: number): string {
  const p = (a: number, d: number) => `${(x + Math.cos(angle + a) * d).toFixed(1)} ${(y + Math.sin(angle + a) * d).toFixed(1)}`;
  return `M${p(0, r)}L${p(2.4, r)}L${p(0, -0.15 * r)}L${p(-2.4, r)}Z`;
}

/**
 * The tracing exercise (A14): a writing area where the child writes the letter with a finger,
 * one stroke at a time. Rules in src/core/tracing.ts; this component draws and listens.
 * - pale road for every stroke, dotted guide on the one to draw, blinking start point with an
 *   arrow that runs along the first part of the stroke;
 * - each stroke checked when the finger lifts: right → neat ink, not yet → the ink fades, the
 *   board shakes gently and a precise hint is written; after 3 misses Nour's light shows the
 *   stroke, then the child tries again;
 * - « réduire les animations »: no shake, no moving arrow, the demonstration shows the stroke
 *   at once.
 */
export function TraceBoard({ letterId, form = 'isolated', level, side, haptics, speaking, invite, onSpeaker, onDone, guided = false, fromMemory = false }: Props) {
  const reduceMotion = useReducedMotion();
  const [trace, setTrace] = useState<TraceState>(() => startTrace(letterId, form));
  const [live, setLive] = useState<Stroke | null>(null);
  const liveRef = useRef<Stroke | null>(null);
  const [missed, setMissed] = useState<{ stroke: Stroke; key: number } | null>(null);
  const finished = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const letter = getLetter(letterId);
  const total = strokeCount(trace);

  // Gentle shake of the board after a miss.
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  // --- Clocks: idle arrow, fading miss, demonstration ---------------------------------------
  const drawing = live !== null;
  const idle = useClock(trace.phase === 'draw' && !drawing && !reduceMotion);
  const demoing = trace.phase === 'demo';
  const demoClock = useClock(demoing);
  const current = trace.phase === 'done' ? undefined : trace.template.strokes[trace.index];
  const demoMs = current ? (reduceMotion ? 900 : demoDuration(current) + 500) : 0;

  useEffect(() => {
    if (demoing && demoClock >= demoMs) setTrace((s) => demoDone(s));
  }, [demoing, demoClock, demoMs]);

  // The missed ink fades away in 600 ms.
  const missClock = useClock(missed !== null);
  useEffect(() => {
    if (missed && missClock > 600) setMissed(null);
  }, [missed, missClock]);

  // The whole letter is written: it glows a moment, then the lesson shows its result.
  const doneTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (trace.phase !== 'done' || finished.current) return;
    finished.current = true;
    if (haptics) successHaptic();
    const alone = tracedAlone(trace);
    // Not cancelled by a re-render: the letter is written, the lesson must move on.
    doneTimer.current = setTimeout(() => onDoneRef.current(alone), reduceMotion ? 250 : 650);
  }, [trace, haptics, reduceMotion]);
  // A51: …but cancelled if the board goes away first (the child left the lesson meanwhile).
  useEffect(() => () => clearTimeout(doneTimer.current), []);

  // --- Finger ------------------------------------------------------------------------------
  const sizeRef = useRef(side);
  const onLayout = useCallback((e: LayoutChangeEvent) => {
    sizeRef.current = e.nativeEvent.layout.width || side;
  }, [side]);
  const pointOf = (e: GestureResponderEvent): Point => [e.nativeEvent.locationX / sizeRef.current, e.nativeEvent.locationY / sizeRef.current];
  const canDraw = trace.phase === 'draw';

  const onGrant = (e: GestureResponderEvent) => {
    if (!canDraw) return;
    const s = addPoint([], pointOf(e));
    liveRef.current = s;
    setLive(s);
  };
  const onMove = (e: GestureResponderEvent) => {
    if (!liveRef.current) return;
    const s = addPoint(liveRef.current, pointOf(e));
    if (s !== liveRef.current) {
      liveRef.current = s;
      setLive(s);
    }
  };
  const onRelease = () => {
    const drawn = liveRef.current;
    liveRef.current = null;
    setLive(null);
    if (!drawn || !canDraw) return;
    const next = submitStroke(trace, drawn, level);
    setTrace(next);
    if (next.last === 'missed') {
      setMissed({ stroke: drawn, key: next.submitted });
      if (haptics) gentleHaptic();
      if (!reduceMotion) {
        shake.value = withSequence(
          withTiming(-9, { duration: 60 }),
          withTiming(8, { duration: 80 }),
          withTiming(-5, { duration: 80 }),
          withTiming(0, { duration: 80 }),
        );
      }
    } else if (next.last === 'accepted' && next.phase !== 'done' && haptics) {
      tapHaptic();
    }
  };

  // --- Drawing -----------------------------------------------------------------------------
  const S = side;
  const strokes = trace.template.strokes;
  const arrow = startArrow(trace);
  const pulse = reduceMotion ? 0.5 : (idle % 1200) / 1200;
  const done = trace.phase === 'done';
  const inkColor = done ? colors.success : colors.ink;

  // The arrow runs along the first 40 % of the stroke, again and again.
  const runner = useMemo(() => {
    if (!current || !arrow || arrow.dot) return undefined;
    const part = partialStroke(current, reduceMotion ? 0.18 : 0.08 + 0.32 * pulse);
    const end = part[part.length - 1];
    return { x: end[0] * S, y: end[1] * S, angle: headingAt(part, arrow.angle) };
  }, [current, arrow, pulse, S, reduceMotion]);

  // A16 tutorial: the light presses on the start point, then slides along the stroke, again and
  // again while the child does not write (still at the start point with reduced motion).
  const guide = useMemo(() => {
    if (!guided || !current || !arrow || demoing || drawing || done) return undefined;
    const slide = isDot(current) ? 0 : demoDuration(current);
    const loop = GUIDE_PRESS + slide + GUIDE_REST;
    const t = reduceMotion ? 0 : idle % loop;
    const k = isDot(current) ? 1 : Math.min(1, Math.max(0, (t - GUIDE_PRESS) / Math.max(1, slide)));
    const part = isDot(current) ? current : partialStroke(current, k);
    const end = part[part.length - 1];
    // The press: the ring spreads out from the start point during the first moment.
    const press = reduceMotion ? 0.6 : Math.min(1, t / GUIDE_PRESS);
    const fade = reduceMotion ? 1 : t > GUIDE_PRESS + slide ? Math.max(0, 1 - (t - GUIDE_PRESS - slide) / GUIDE_REST) : 1;
    return { path: k > 0 && !isDot(current) ? svgPath(part, S) : undefined, x: end[0] * S, y: end[1] * S, press, fade };
  }, [guided, current, arrow, demoing, drawing, done, idle, S, reduceMotion]);

  // Demonstration: Nour's light draws the stroke little by little.
  const demo = useMemo(() => {
    if (!demoing || !current) return undefined;
    const k = reduceMotion ? 1 : Math.min(1, Math.max(0, (demoClock - 250) / (demoMs - 500)));
    const part = isDot(current) ? current : partialStroke(current, k);
    const end = part[part.length - 1];
    return { path: svgPath(part, S), x: end[0] * S, y: end[1] * S };
  }, [demoing, current, demoClock, demoMs, S, reduceMotion]);

  const baseline = fittedBaseline(trace.form);

  // A51 (performance): the clocks above redraw the board about 30 times a second, and every
  // finger move redraws it too. The layers that do not move (writing line, roads, written
  // strokes, dotted guide) are built once per stroke, so React skips them on those redraws.
  const written = trace.index;
  const staticLayers = useMemo(
    () => (
      <G>
        {/* Writing line, like in a notebook */}
        <Line x1={S * 0.06} x2={S * 0.94} y1={baseline * S} y2={baseline * S} stroke={colors.border} strokeWidth={2} strokeDasharray="10 8" />

        {/* The road of every stroke */}
        <G opacity={done ? 0.5 : fromMemory ? 0 : 1}>
          {strokes.map((s, i) =>
            isDot(s) ? (
              <Circle key={`l${i}`} cx={s[0][0] * S} cy={s[0][1] * S} r={LANE * 0.55 * S} fill={colors.surfaceSunk} />
            ) : (
              <Path key={`l${i}`} d={svgPath(s, S)} stroke={colors.surfaceSunk} strokeWidth={LANE * S} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            ),
          )}
        </G>

        {/* Strokes already written: neat ink */}
        {strokes.slice(0, written).map((s, i) =>
          isDot(s) ? (
            <Circle key={`d${i}`} cx={s[0][0] * S} cy={s[0][1] * S} r={INK * 0.75 * S} fill={inkColor} />
          ) : (
            <Path key={`d${i}`} d={svgPath(s, S)} stroke={inkColor} strokeWidth={INK * S} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ),
        )}

        {/* The stroke to write now: dotted guide */}
        {current && !isDot(current) && !demoing && !fromMemory && (
          <Path
            d={svgPath(current, S)}
            stroke={colors.borderStrong}
            strokeWidth={GUIDE_DOT * S}
            strokeDasharray={`0.1 ${GUIDE_GAP * S}`}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        )}
      </G>
    ),
    [S, baseline, done, strokes, written, inkColor, current, demoing, fromMemory],
  );

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <SpeakerButton size={64} speaking={speaking} invite={invite} onPress={onSpeaker} accessibilityLabel={fr.lessonScreen.listen} />
        <View style={styles.model} accessible accessibilityLabel={`${t.model} : ${letter.nameFr}${form === 'isolated' ? '' : `, ${fr.lessonScreen.formLabel[form]}`}`}>
          <ArabicText size={52}>{formOf(letter, form)}</ArabicText>
          {form !== 'isolated' && (
            <AppText variant="caption" bold color={colors.goldInk} style={styles.modelLabel}>
              {fr.lessonScreen.formLabel[form]}
            </AppText>
          )}
        </View>
        <View style={styles.pips} accessible accessibilityLabel={t.strokes(trace.index, total)}>
          {strokes.map((_, i) => (
            <View
              key={i}
              style={[
                styles.pip,
                i < trace.index && styles.pipDone,
                i === trace.index && !done && styles.pipNow,
              ]}
            />
          ))}
        </View>
      </View>

      <Animated.View style={[styles.boardEdge, { width: S + 2 * BORDER + 6 }, shakeStyle]}>
        <View
          style={[styles.board, { width: S + 2 * BORDER, height: S + 2 * BORDER }, done && styles.boardDone]}
          accessible
          accessibilityLabel={t.board(letter.nameFr)}
        >
          <Svg width={S} height={S} pointerEvents="none">
            {/* Writing line, roads, written strokes, dotted guide (memoised, see above) */}
            {staticLayers}

            {/* Blinking start point and its arrow */}
            {arrow && !demoing && !drawing && (
              <G>
                <Circle cx={arrow.at[0] * S} cy={arrow.at[1] * S} r={(START + 0.05 * pulse) * S} fill={colors.success} opacity={0.35 * (1 - pulse)} />
                <Circle cx={arrow.at[0] * S} cy={arrow.at[1] * S} r={START * S} fill={colors.success} />
                {runner && !guide && <Path d={arrowPath(runner.x, runner.y, runner.angle, 0.035 * S)} fill={colors.onColor} stroke={colors.successDark} strokeWidth={2} strokeLinejoin="round" />}
              </G>
            )}

            {/* A16 tutorial: Nour's light shows the gesture (press, then slide) */}
            {guide && (
              <G opacity={guide.fade}>
                {guide.path && (
                  <Path d={guide.path} stroke={colors.gold} strokeWidth={INK * S} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.45} />
                )}
                {guide.press < 1 && arrow && (
                  <Circle
                    cx={arrow.at[0] * S}
                    cy={arrow.at[1] * S}
                    r={(0.04 + 0.08 * guide.press) * S}
                    fill="none"
                    stroke={colors.gold}
                    strokeWidth={4}
                    opacity={0.9 * (1 - guide.press)}
                  />
                )}
                <Circle cx={guide.x} cy={guide.y} r={0.085 * S} fill={colors.gold} opacity={0.3} />
                <Circle cx={guide.x} cy={guide.y} r={0.05 * S} fill={colors.goldSoft} stroke={colors.gold} strokeWidth={4} />
                <Circle cx={guide.x} cy={guide.y} r={0.018 * S} fill={colors.onColor} />
              </G>
            )}

            {/* Nour's light shows the stroke */}
            {demo && (
              <G>
                <Path d={demo.path} stroke={colors.gold} strokeWidth={INK * S} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <Circle cx={demo.x} cy={demo.y} r={0.085 * S} fill={colors.gold} opacity={0.3} />
                <Circle cx={demo.x} cy={demo.y} r={0.045 * S} fill={colors.goldSoft} stroke={colors.gold} strokeWidth={3} />
              </G>
            )}

            {/* A missed stroke fades away */}
            {missed && (
              <Path
                d={svgPath(missed.stroke, S)}
                stroke={colors.gentle}
                strokeWidth={INK * S}
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
                opacity={Math.max(0, 1 - missClock / 600)}
              />
            )}

            {/* The finger's ink */}
            {live && (
              <Path d={svgPath(live, S)} stroke={colors.primary} strokeWidth={INK * S} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            )}
          </Svg>

          {/* Touch layer (no children: touch positions are relative to it on every platform). */}
          <View
            style={StyleSheet.absoluteFill}
            onLayout={onLayout}
            onStartShouldSetResponder={() => canDraw}
            onMoveShouldSetResponder={() => canDraw}
            onResponderTerminationRequest={() => false}
            onResponderGrant={onGrant}
            onResponderMove={onMove}
            onResponderRelease={onRelease}
            onResponderTerminate={onRelease}
          />
        </View>
      </Animated.View>

      <View style={styles.hintRow} accessibilityLiveRegion="polite">
        {demoing ? (
          <Hint icon="star" color={colors.goldInk} bg={colors.goldSoft} text={t.watch} />
        ) : trace.last === 'given' && !done ? (
          <Hint icon="star" color={colors.goldInk} bg={colors.goldSoft} text={t.given} />
        ) : trace.hint && !done ? (
          <Hint icon="arrow" color={colors.gentleDark} bg={colors.gentleSoft} text={t.hints[trace.hint]} />
        ) : trace.demoed && !done ? (
          <Hint icon="check" color={colors.successDark} bg={colors.successSoft} text={t.yourTurn} />
        ) : null}
      </View>
    </View>
  );
}

function Hint({ icon, color, bg, text }: { icon: 'star' | 'arrow' | 'check'; color: string; bg: string; text: string }) {
  return (
    <View style={[styles.hint, { backgroundColor: bg }]}>
      <Icon name={icon} size={20} color={color} />
      <AppText variant="body" bold color={color} style={styles.hintText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { alignItems: 'center', gap: space.m },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  model: {
    minWidth: 84, minHeight: 84, paddingHorizontal: space.s, borderRadius: radius.m, backgroundColor: colors.goldSoft,
    borderWidth: 3, borderColor: colors.gold, alignItems: 'center', justifyContent: 'center',
  },
  modelLabel: { marginTop: -10, marginBottom: 2 },
  pips: { flexDirection: 'row-reverse', gap: 6 },
  pip: { width: 16, height: 16, borderRadius: 8, backgroundColor: colors.surfaceSunk, borderWidth: 2, borderColor: colors.border },
  pipDone: { backgroundColor: colors.success, borderColor: colors.successDark },
  pipNow: { borderColor: colors.success, borderWidth: 3 },
  boardEdge: { borderRadius: radius.l + 3, backgroundColor: colors.border, paddingBottom: 6, alignItems: 'center' },
  board: {
    borderRadius: radius.l, backgroundColor: colors.surface, borderWidth: BORDER, borderColor: colors.border, overflow: 'hidden',
  },
  boardDone: { borderColor: colors.success },
  hintRow: { minHeight: 48, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  hint: {
    flexDirection: 'row', alignItems: 'center', gap: space.s, borderRadius: radius.round, paddingHorizontal: space.m,
    paddingVertical: space.s, maxWidth: '100%',
  },
  hintText: { flexShrink: 1 },
});
