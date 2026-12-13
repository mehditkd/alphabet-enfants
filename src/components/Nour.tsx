import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type EasingFunction,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import type { LanternColor } from '../core/db/repo';
import {
  glowLevel,
  glowParams,
  isOneShot,
  LANTERN_PALETTES,
  MOOD_MOTION,
  NOUR_BOX,
  NOUR_FLAME,
  NOUR_LIGHT,
  NOUR_PIVOT,
  hopPlan,
  peakHalo,
  raysSpinMs,
  type GlowLevel,
  type Hop,
  type NourMood,
} from '../core/nour';
import { fr } from '../i18n/fr';
import { Icon } from './Icon';

// Nour, the lantern mascot (docs/SPEC.md §3, docs/CHARTE.md). No face, no eyes, no mouth:
// she expresses everything with light and movement. Purely visual: the voice and the
// vibration that go with a mood are played by the screen (Voice interface, haptics).

type Props = {
  /** What Nour is doing. `success` and `gentle` play once then go back to `idle`. */
  mood?: NourMood;
  /** Change this number to replay the same one-shot mood (e.g. two right answers in a row). */
  playKey?: number;
  /** Current streak in days: Nour shines brighter as it grows (never sad at 0). */
  streak?: number;
  /** Or force a glow level directly (0–4); wins over `streak`. */
  level?: GlowLevel;
  /** The child's lantern colour (profile setting). The light itself is always gold. */
  color?: LanternColor;
  /** Width of the whole drawing, halo included (dp). The lantern is 60 % of it. */
  size?: number;
  /** Called when a one-shot mood has finished playing. */
  onMoodEnd?: (mood: NourMood) => void;
  style?: StyleProp<ViewStyle>;
};

const SPARKLES = 6;

/** The hops of `hopPlan` as one animation: quick lift, landing with `landing` easing. */
function hopSequence(hops: readonly Hop[], lift: number, landing: EasingFunction) {
  return withSequence(
    ...hops.flatMap((h) => [
      withTiming(lift * h.height, { duration: h.upMs, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: h.downMs, easing: landing }),
    ]),
  );
}

export function Nour({ mood = 'idle', playKey = 0, streak = 0, level, color = 'gold', size = 200, onMoodEnd, style }: Props) {
  const reduceMotion = useReducedMotion();
  const lvl: GlowLevel = level ?? glowLevel(streak);
  const glow = glowParams(lvl);
  const palette = LANTERN_PALETTES[color] ?? LANTERN_PALETTES.gold;

  // One-shot moods fall back to idle by themselves.
  const [shown, setShown] = useState<NourMood>(mood);
  const endRef = useRef(onMoodEnd);
  endRef.current = onMoodEnd;
  useEffect(() => {
    setShown(mood);
    if (!isOneShot(mood)) return;
    const id = setTimeout(() => {
      setShown('idle');
      endRef.current?.(mood);
    }, MOOD_MOTION[mood].duration);
    return () => clearTimeout(id);
  }, [mood, playKey]);

  // Geometry (dp).
  const L = size * 0.6; // lantern width
  const unit = L / NOUR_BOX.width;
  const lanternH = NOUR_BOX.height * unit;
  const boxH = size * 1.05;
  const lanternLeft = (size - L) / 2;
  const lanternTop = size * 0.1;
  const centerY = lanternTop + 72 * unit; // optical centre of the glass
  const pivotDy = (NOUR_PIVOT.y - NOUR_BOX.height / 2) * unit;
  const flameW = NOUR_FLAME.width * unit;
  const flameH = NOUR_FLAME.height * unit;

  // Animated values.
  const sway = useSharedValue(0); // degrees
  const hop = useSharedValue(0); // dp (negative = up)
  const flame = useSharedValue(1); // multiplier
  const halo = useSharedValue(glow.haloOpacity);
  const party = useSharedValue(0); // 0..1, rays and sparkles of `celebrate`
  const spin = useSharedValue(0); // degrees, rays
  const spark = useSharedValue(0); // 0..1, rising stars

  useEffect(() => {
    const all = [sway, hop, flame, halo, party, spin, spark];
    all.forEach((v) => cancelAnimation(v));
    const m = MOOD_MOTION[shown];
    const base = glow.haloOpacity;
    const peak = peakHalo(lvl, shown);
    const lift = -m.hop * L;
    const ease = Easing.inOut(Easing.sin);

    if (reduceMotion) {
      // No movement: the mood is only told by the light.
      sway.value = 0;
      hop.value = 0;
      flame.value = shown === 'gentle' ? 0.92 : shown === 'idle' ? 1 : 1.12;
      halo.value = shown === 'idle' ? base : peak;
      party.value = shown === 'celebrate' ? 1 : 0;
      spin.value = 0;
      spark.value = 0.35;
      return;
    }

    switch (shown) {
      case 'idle': {
        const q = m.duration / 4;
        sway.value = withSequence(
          withTiming(m.sway, { duration: q, easing: ease }),
          withRepeat(withSequence(withTiming(-m.sway, { duration: 2 * q, easing: ease }), withTiming(m.sway, { duration: 2 * q, easing: ease })), -1),
        );
        hop.value = withTiming(0, { duration: 250 });
        flame.value = withRepeat(withSequence(withTiming(m.flame, { duration: 380, easing: ease }), withTiming(0.96, { duration: 460, easing: ease })), -1, true);
        halo.value = withRepeat(withSequence(withTiming(Math.min(1, base + 0.07), { duration: 1300, easing: ease }), withTiming(base, { duration: 1300, easing: ease })), -1);
        party.value = withTiming(0, { duration: 300 });
        spin.value = 0;
        const turn = raysSpinMs(lvl, 'idle'); // 0 when no rays are shown: nothing to spin
        if (turn > 0) spin.value = withRepeat(withTiming(360, { duration: turn, easing: Easing.linear }), -1);
        break;
      }
      case 'success': {
        hop.value = hopSequence(hopPlan('success').hops, lift, Easing.bounce);
        sway.value = withSequence(withTiming(m.sway, { duration: 150 }), withTiming(-m.sway, { duration: 260, easing: ease }), withTiming(0, { duration: 320, easing: ease }));
        flame.value = withSequence(withTiming(m.flame, { duration: 200 }), withTiming(1, { duration: 600, easing: ease }));
        halo.value = withSequence(withTiming(peak, { duration: 200 }), withTiming(base, { duration: 650, easing: ease }));
        party.value = withTiming(0, { duration: 200 });
        break;
      }
      case 'gentle': {
        // A calm "almost": slow sway, the flame dips a little and comes back. No shake.
        sway.value = withSequence(
          withTiming(m.sway, { duration: 380, easing: ease }),
          withTiming(-m.sway * 0.6, { duration: 460, easing: ease }),
          withTiming(0, { duration: 520, easing: ease }),
        );
        hop.value = withTiming(0, { duration: 200 });
        flame.value = withSequence(withTiming(m.flame, { duration: 380, easing: ease }), withTiming(1, { duration: 900, easing: ease }));
        halo.value = withSequence(withTiming(peak, { duration: 380, easing: ease }), withTiming(base, { duration: 900, easing: ease }));
        party.value = withTiming(0, { duration: 200 });
        break;
      }
      case 'celebrate': {
        const d = m.duration;
        const plan = hopPlan('celebrate');
        hop.value = withRepeat(
          withSequence(
            hopSequence(plan.hops, lift, Easing.in(Easing.quad)),
            withDelay(plan.restMs, withTiming(0, { duration: 1 })),
          ),
          -1,
        );
        sway.value = withRepeat(withSequence(withTiming(m.sway, { duration: d / 4, easing: ease }), withTiming(-m.sway, { duration: d / 2, easing: ease }), withTiming(0, { duration: d / 4, easing: ease })), -1);
        flame.value = withRepeat(withSequence(withTiming(m.flame, { duration: 300 }), withTiming(1.05, { duration: 400, easing: ease })), -1, true);
        halo.value = withRepeat(withSequence(withTiming(peak, { duration: 400 }), withTiming(Math.max(base, peak - 0.15), { duration: 500, easing: ease })), -1, true);
        party.value = withTiming(1, { duration: 300 });
        spin.value = 0;
        spin.value = withRepeat(withTiming(360, { duration: raysSpinMs(lvl, 'celebrate'), easing: Easing.linear }), -1);
        spark.value = 0;
        spark.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1);
        break;
      }
    }
    return () => all.forEach((v) => cancelAnimation(v));
    // playKey: replay the same mood. Shared values are stable refs.
  }, [shown, playKey, lvl, reduceMotion, L]);

  const raysAlways = glow.rays;
  const hopStyle = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  const swayStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pivotDy }, { rotate: `${sway.value}deg` }, { translateY: -pivotDy }],
  }));
  const flameStyle = useAnimatedStyle(() => {
    const s = flame.value * glow.flameScale;
    return {
      transform: [{ translateY: flameH / 2 }, { scaleY: s }, { scaleX: 0.92 + 0.08 * s }, { translateY: -flameH / 2 }],
    };
  });
  const haloStyle = useAnimatedStyle(() => ({ opacity: halo.value, transform: [{ scale: 0.96 + 0.08 * halo.value }] }));
  const raysStyle = useAnimatedStyle(() => ({
    opacity: Math.max(raysAlways ? 0.35 : 0, 0.75 * party.value),
    transform: [{ rotate: `${spin.value}deg` }],
  }));

  const haloSize = size * glow.haloScale;
  const raysSize = size * 1.15;
  const label = fr.nour.label(lvl, shown);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[{ width: size, height: boxH }, style]}
    >
      <Animated.View style={[StyleSheet.absoluteFill, hopStyle]}>
        {/* Rays (celebrate, or a radiant streak) */}
        <Animated.View
          pointerEvents="none"
          style={[styles.abs, { width: raysSize, height: raysSize, left: (size - raysSize) / 2, top: centerY - raysSize / 2 }, raysStyle]}
        >
          <Rays />
        </Animated.View>

        {/* Halo */}
        <Animated.View
          pointerEvents="none"
          style={[styles.abs, { width: haloSize, height: haloSize, left: (size - haloSize) / 2, top: centerY - haloSize / 2 }, haloStyle]}
        >
          <Halo />
        </Animated.View>

        {/* The lantern, swaying from its ring */}
        <Animated.View style={[styles.abs, { left: lanternLeft, top: lanternTop, width: L, height: lanternH }, swayStyle]}>
          <LanternBack color={color} glass={palette.glass} />
          <Animated.View
            style={[
              styles.abs,
              {
                left: (NOUR_FLAME.cx - NOUR_FLAME.width / 2) * unit,
                top: (NOUR_FLAME.baseY - NOUR_FLAME.height) * unit,
                width: flameW,
                height: flameH,
              },
              flameStyle,
            ]}
          >
            <Flame />
          </Animated.View>
          <LanternFront palette={palette} litBeads={glow.litBeads} starLit={glow.starLit} />
        </Animated.View>

        {/* Rising stars (celebrate) */}
        {Array.from({ length: SPARKLES }, (_, i) => (
          <Sparkle key={i} index={i} progress={spark} party={party} size={size} centerY={centerY} />
        ))}
      </Animated.View>
    </View>
  );
}

// ---- Drawing (viewBox 100 × 140) -------------------------------------------------------

const BODY =
  'M31 35 L69 35 C76 52 78 62 78 72 C78 86 74 98 68 106 L32 106 C26 98 22 86 22 72 C22 62 24 52 31 35 Z';

function LanternBack({ color, glass }: { color: string; glass: string }) {
  const id = `nourInside-${color}`;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${NOUR_BOX.width} ${NOUR_BOX.height}`}>
      <Defs>
        <RadialGradient id={id} cx="50" cy="80" r="46" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={NOUR_LIGHT.flameCore} stopOpacity={1} />
          <Stop offset="0.45" stopColor={NOUR_LIGHT.flameInner} stopOpacity={1} />
          <Stop offset="1" stopColor={glass} stopOpacity={1} />
        </RadialGradient>
      </Defs>
      <Path d={BODY} fill={`url(#${id})`} />
    </Svg>
  );
}

function LanternFront({ palette, litBeads, starLit }: { palette: (typeof LANTERN_PALETTES)[LanternColor]; litBeads: number; starLit: boolean }) {
  const { metal, metalDark, metalLight, glass } = palette;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${NOUR_BOX.width} ${NOUR_BOX.height}`}>
      {/* Hanging ring and dome */}
      <Circle cx={50} cy={8} r={5} fill="none" stroke={metalDark} strokeWidth={3} />
      <Path d="M34 30 C34 21 43 15.5 50 13 C57 15.5 66 21 66 30 Z" fill={metal} />
      <Path d="M39 27 C40 21 45 18 50 16.5" fill="none" stroke={metalLight} strokeWidth={2} strokeLinecap="round" opacity={0.8} />
      <Rect x={29} y={29} width={42} height={7} rx={2.5} fill={metalDark} />

      {/* Tinted glass over the flame */}
      <Path d={BODY} fill={glass} opacity={0.22} />

      {/* Frame: outline, two curved mullions, pointed arches */}
      <Path d={BODY} fill="none" stroke={metal} strokeWidth={3.2} strokeLinejoin="round" />
      <Path d="M42 36 C37.5 56 36 76 38.5 105" fill="none" stroke={metal} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M58 36 C62.5 56 64 76 61.5 105" fill="none" stroke={metal} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M41.5 58 Q50 46 58.5 58" fill="none" stroke={metal} strokeWidth={2} strokeLinecap="round" />
      <Path d="M27.5 60 Q32 52 37.5 58" fill="none" stroke={metal} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M62.5 58 Q68 52 72.5 60" fill="none" stroke={metal} strokeWidth={1.8} strokeLinecap="round" />

      {/* Eight-pointed star window (lit gold from a 3-day streak) */}
      <G transform="translate(50 44)">
        <Rect x={-5} y={-5} width={10} height={10} rx={0.8} fill={starLit ? NOUR_LIGHT.flameOuter : glass} stroke={metal} strokeWidth={1.4} />
        <Rect x={-5} y={-5} width={10} height={10} rx={0.8} fill={starLit ? NOUR_LIGHT.flameOuter : glass} stroke={metal} strokeWidth={1.4} transform="rotate(45)" />
        <Circle r={2.2} fill={starLit ? NOUR_LIGHT.flameCore : metalLight} />
      </G>

      {/* Glass reflection */}
      <Path d="M28 66 C28 58 30 50 33.5 42" fill="none" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" opacity={0.55} />

      {/* Base band with 4 beads: one more lights up per streak level */}
      <Rect x={27} y={104} width={46} height={8} rx={2.5} fill={metalDark} />
      {[0, 1, 2, 3].map((i) => (
        <Circle
          key={i}
          cx={38 + i * 8}
          cy={108}
          r={2.3}
          fill={i < litBeads ? NOUR_LIGHT.flameInner : metal}
          stroke={i < litBeads ? NOUR_LIGHT.flameOuter : metalDark}
          strokeWidth={0.8}
        />
      ))}
      <Path d="M34 112 L66 112 L60 122 L40 122 Z" fill={metal} />
      <Rect x={36} y={121} width={28} height={4.5} rx={2} fill={metalDark} />
    </Svg>
  );
}

function Flame() {
  const w = NOUR_FLAME.width;
  const h = NOUR_FLAME.height;
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox={`0 0 ${w} ${h}`}>
      <Path d="M9 0 C12 8 18 13 18 21 C18 26.5 14 30 9 30 C4 30 0 26.5 0 21 C0 13 6 8 9 0 Z" fill={NOUR_LIGHT.flameOuter} />
      <Path d="M9 9 C11 14 14 17.5 14 22 C14 26 12 28.5 9 28.5 C6 28.5 4 26 4 22 C4 17.5 7 14 9 9 Z" fill={NOUR_LIGHT.flameInner} />
      <Ellipse cx={9} cy={24} rx={3} ry={4} fill={NOUR_LIGHT.flameCore} />
    </Svg>
  );
}

function Halo() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
      <Defs>
        <RadialGradient id="nourHalo" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={NOUR_LIGHT.halo} stopOpacity={0.95} />
          <Stop offset="0.55" stopColor={NOUR_LIGHT.halo} stopOpacity={0.4} />
          <Stop offset="1" stopColor={NOUR_LIGHT.halo} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={50} cy={50} r={50} fill="url(#nourHalo)" />
    </Svg>
  );
}

function Rays() {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100">
      {Array.from({ length: 12 }, (_, i) => (
        <G key={i} transform={`rotate(${i * 30} 50 50)`}>
          {i % 2 === 0 ? (
            <Path d="M48 14 L52 14 L50 2 Z" fill={NOUR_LIGHT.sparkle} strokeLinejoin="round" />
          ) : (
            <Circle cx={50} cy={7} r={1.8} fill={NOUR_LIGHT.sparkle} />
          )}
        </G>
      ))}
    </Svg>
  );
}

type SparkleProps = { index: number; progress: SharedValue<number>; party: SharedValue<number>; size: number; centerY: number };

function Sparkle({ index, progress, party, size, centerY }: SparkleProps) {
  // Spread around the lantern, alternating left and right.
  const { x, phase, s } = useMemo(() => {
    const side = index % 2 === 0 ? -1 : 1;
    const spread = 0.24 + 0.08 * Math.floor(index / 2);
    return { x: size / 2 + side * spread * size, phase: index / SPARKLES, s: size * (0.07 + 0.015 * (index % 3)) };
  }, [index, size]);
  const style = useAnimatedStyle(() => {
    const p = (progress.value + phase) % 1;
    return {
      opacity: party.value * Math.sin(Math.PI * p),
      transform: [{ translateY: -p * size * 0.55 }, { rotate: `${p * 90}deg` }, { scale: 0.6 + 0.6 * Math.sin(Math.PI * p) }],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.abs, { left: x - s / 2, top: centerY + size * 0.1, width: s, height: s }, style]}>
      <Icon name="star" size={s} color={NOUR_LIGHT.sparkle} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
});
