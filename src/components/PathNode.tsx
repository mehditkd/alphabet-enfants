import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import type { LessonStatus } from '../core/curriculum';
import { getLetter } from '../core/letters';
import { getOpening, openingText } from '../core/openings';
import { syllableText } from '../core/syllables';
import { parseVerseId, verseWords } from '../core/verses';
import type { NodeGlyph } from '../core/path';
import { Icon } from './Icon';
import { colors, motion, PATH_TINTS, radius, touch } from './theme';
import { AppText, ArabicText, QuranText } from './Typography';

/** Resolved colours of a unit on the path (they change in turn, see PATH_TINTS in theme.ts). */
export function pathTint(tint: number): { face: string; edge: string } {
  const t = PATH_TINTS[((tint % PATH_TINTS.length) + PATH_TINTS.length) % PATH_TINTS.length];
  return { face: colors[t.face], edge: colors[t.edge] };
}

type Props = {
  status: LessonStatus;
  glyph: NodeGlyph;
  stars: number;
  tint: number;
  selected: boolean;
  size?: number;
  /** Current lesson only: part of the unit already done (0–1), drawn as a ring around the node. */
  progress?: number;
  /** Current lesson only: word in the little bouncing tag above the node (« Commencer »). */
  tag?: string;
  accessibilityLabel: string;
  onPress: () => void;
};

/** Thickness of the 3D side under a node (thicker than buttons: the path is the toy). */
export const NODE_EDGE = 8;
/** Room around the node for the progress ring. */
const RING_GAP = 7;
const RING_WIDTH = 8;

function appearance(status: LessonStatus, tint: number) {
  switch (status) {
    case 'done':
      return { face: colors.gold, edge: colors.goldDark, ink: colors.goldInk };
    case 'locked':
      return { face: colors.locked, edge: colors.borderStrong, ink: colors.disabledInk };
    default:
      return { ...pathTint(tint), ink: colors.onColor };
  }
}

function Glyph({ glyph, color, size }: { glyph: NodeGlyph; color: string; size: number }) {
  switch (glyph.kind) {
    case 'letter':
      return (
        <ArabicText size={size * 0.46} bold color={color} style={{ lineHeight: size * 0.9 }}>
          {getLetter(glyph.letterId).char}
        </ArabicText>
      );
    case 'practice':
      return <Icon name="star" size={size * 0.46} color={color} />;
    case 'review':
      return <Icon name="review" size={size * 0.46} color={color} />;
    case 'assemble':
      return <Icon name="assemble" size={size * 0.5} color={color} />;
    case 'opening': {
      // A40b: the official opening (KFGQPC text), smaller when it has more letters.
      const n = getOpening(glyph.openingId).letters.length;
      const fs = size * (n <= 2 ? 0.44 : n === 3 ? 0.38 : n === 4 ? 0.3 : 0.25);
      return (
        <QuranText size={fs} color={color} style={{ lineHeight: size * 0.9 }} numberOfLines={1}>
          {openingText(getOpening(glyph.openingId).ref)}
        </QuranText>
      );
    }
    case 'verse':
      // A41: the end-of-verse mark of the official text (its number), in the mushaf font.
      return (
        <QuranText size={size * 0.42} color={color} style={{ lineHeight: size * 0.9 }} numberOfLines={1}>
          {verseWords(glyph.verseId).end ?? String(parseVerseId(glyph.verseId).ayah)}
        </QuranText>
      );
    case 'syllable':
      // A40c: the letter with its vowel, all in the node colour (the mark is not coloured here).
      return (
        <ArabicText size={size * 0.4} bold color={color} style={{ lineHeight: size * 0.9 }}>
          {syllableText(glyph.syllableId)}
        </ArabicText>
      );
  }
}

/** Ring around the current lesson: grey track, filled in the unit colour as lessons are done. */
function ProgressRing({ size, progress, color }: { size: number; progress: number; color: string }) {
  const r = (size - RING_WIDTH) / 2;
  const c = 2 * Math.PI * r;
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.surfaceSunk} strokeWidth={RING_WIDTH} fill="none" />
      {progress > 0 && (
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={RING_WIDTH}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c * progress} ${c}`}
          // Starts at the top and fills clockwise.
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
    </Svg>
  );
}

/** Light reflection on the top of a node: the button looks round and shiny, like a sweet. */
function Shine({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} style={StyleSheet.absoluteFill} pointerEvents="none">
      <Ellipse cx={size * 0.5} cy={size * 0.25} rx={size * 0.3} ry={size * 0.12} fill="#FFFFFF" opacity={0.2} />
    </Svg>
  );
}

/**
 * One round lesson on the path: a thick 3D button that sinks when touched. The current lesson
 * wears a progress ring (lessons of the unit done), breathes, and has a small tag bouncing above
 * it, so a child who cannot read still knows where to touch.
 */
export function PathNode({ status, glyph, stars, tint, selected, size = touch.big, progress = 0, tag, accessibilityLabel, onPress }: Props) {
  const a = appearance(status, tint);
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(0);
  const bounce = useSharedValue(0);
  const isCurrent = status === 'current';
  const outer = size + 2 * (RING_GAP + RING_WIDTH);

  useEffect(() => {
    if (isCurrent && !reduceMotion) {
      pulse.value = 0;
      pulse.value = withRepeat(withTiming(1, { duration: motion.pulse * 1.6, easing: Easing.out(Easing.quad) }), -1, false);
      bounce.value = withRepeat(
        withSequence(
          withTiming(-7, { duration: 420, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) }),
          withTiming(0, { duration: 500 }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(pulse);
      cancelAnimation(bounce);
      pulse.value = 0;
      bounce.value = 0;
    }
  }, [isCurrent, reduceMotion, pulse, bounce]);

  const haloStyle = useAnimatedStyle(() => ({
    opacity: isCurrent ? 0.35 * (1 - pulse.value) : 0,
    transform: [{ scale: 1 + 0.35 * pulse.value }],
  }));
  const tagStyle = useAnimatedStyle(() => ({ transform: [{ translateY: bounce.value }] }));

  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: outer, height: outer + NODE_EDGE, alignItems: 'center', justifyContent: 'center' }}>
        {isCurrent && (
          <Animated.View
            pointerEvents="none"
            style={[styles.halo, { width: outer, height: outer, backgroundColor: a.face, top: 0 }, haloStyle]}
          />
        )}
        {isCurrent && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, width: outer, height: outer }}>
            <ProgressRing size={outer} progress={progress} color={a.face} />
          </View>
        )}
        {selected && !isCurrent && (
          <View pointerEvents="none" style={[styles.ring, { width: outer, height: outer, top: 0, borderColor: a.face }]} />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          // A51: a closed lesson still answers a touch (wobble, back to the lesson to play): not
          // « disabled » for screen readers; its label already says « pas encore ouverte ».
          accessibilityState={{ selected }}
          onPress={onPress}
          hitSlop={10}
          style={{ width: size, height: size + NODE_EDGE, position: 'absolute', top: RING_GAP + RING_WIDTH - NODE_EDGE / 2 }}
        >
          {({ pressed }) => (
            <View style={[styles.round, { width: size, height: size, backgroundColor: a.edge, top: NODE_EDGE }]}>
              <View
                style={[
                  styles.round,
                  styles.face,
                  { width: size, height: size, backgroundColor: a.face, top: pressed ? -1 : -NODE_EDGE },
                ]}
              >
                {status !== 'locked' && <Shine size={size} />}
                <Glyph glyph={glyph} color={a.ink} size={size} />
                {status === 'locked' && (
                  <View style={styles.lockBadge}>
                    <Icon name="lock" size={18} color={colors.disabledInk} />
                  </View>
                )}
              </View>
            </View>
          )}
        </Pressable>
        {isCurrent && tag !== undefined && (
          <Animated.View pointerEvents="none" style={[styles.tagWrap, tagStyle]}>
            <View style={[styles.tag, { borderColor: colors.border }]}>
              <AppText variant="caption" bold color={a.face} style={styles.tagText} numberOfLines={1}>
                {tag}
              </AppText>
            </View>
            <View style={styles.tagTip} />
          </Animated.View>
        )}
      </View>
      {status === 'done' || stars > 0 ? (
        <View style={styles.stars} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {[0, 1, 2].map((i) => (
            <Icon key={i} name="star" size={18} color={i < stars ? colors.gold : colors.surfaceSunk} />
          ))}
        </View>
      ) : (
        <View style={styles.starsSpace} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  round: { borderRadius: radius.round },
  face: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  halo: { position: 'absolute', borderRadius: radius.round },
  ring: { position: 'absolute', borderRadius: radius.round, borderWidth: 5 },
  lockBadge: {
    position: 'absolute', bottom: 6, right: 6, width: 26, height: 26, borderRadius: 13,
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  tagWrap: { position: 'absolute', top: -34, alignItems: 'center' },
  tag: {
    backgroundColor: colors.surface, borderRadius: radius.s, borderWidth: 2, borderBottomWidth: 4,
    paddingHorizontal: 12, paddingVertical: 2,
  },
  tagText: { textTransform: 'uppercase', letterSpacing: 0.5 },
  tagTip: {
    width: 0, height: 0, marginTop: -1,
    borderLeftWidth: 8, borderRightWidth: 8, borderTopWidth: 8,
    borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: colors.border,
  },
  // The box keeps room for the ring under every node: pull the stars up against the node.
  stars: { flexDirection: 'row', gap: 2, height: 20, marginTop: -(RING_GAP + RING_WIDTH) + 2 },
  starsSpace: { height: 22 - (RING_GAP + RING_WIDTH) },
});
