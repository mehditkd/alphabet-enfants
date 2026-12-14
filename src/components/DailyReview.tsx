import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import type { DailyReviewState } from '../core/dailyReview';
import type { LanternColor } from '../core/db/repo';
import { getLetter } from '../core/letters';
import { MOTION, POP_SPRING } from '../core/motion';
import { fr } from '../i18n/fr';
import { BigButton } from './BigButton';
import { Icon } from './Icon';
import { Nour } from './Nour';
import { Sink } from './Sink';
import { colors, motion, radius, space, touch } from './theme';
import { AppText, ArabicText } from './Typography';

// A15 — the daily review on the path: a round button in the top bar (circular arrows, a gold
// dot that breathes when letters are waiting, a gold check once done today), and the sheet it
// opens (the letters to review, big enough to touch and hear, one big « Réviser » button).
// Nothing is said automatically (A08): touching a letter says it, in Arabic.

const t = fr.dailyReview;
/** Same size as the speaker beside it: at least `touch.min` (A51). */
const SIZE = touch.min;
const EDGE = 5;
/** Letter tiles of the sheet: 4 fit on one line of a 390 px phone, still ≥ 64 dp to touch. */
const TILE = 64;

/** Round 3D button of the top bar. Hidden by the caller when there is nothing to review. */
export function ReviewButton({ state, onPress }: { state: Exclude<DailyReviewState, 'none'>; onPress: () => void }) {
  const reduce = useReducedMotion();
  const halo = useSharedValue(0);
  const ready = state === 'ready';
  useEffect(() => {
    if (ready && !reduce) {
      halo.value = 0;
      halo.value = withRepeat(withTiming(1, { duration: motion.pulse * 1.4, easing: Easing.out(Easing.quad) }), -1, false);
    } else {
      cancelAnimation(halo);
      halo.value = 0;
    }
  }, [ready, reduce, halo]);
  const haloStyle = useAnimatedStyle(() => ({ opacity: 0.6 * (1 - halo.value), transform: [{ scale: 1 + 0.9 * halo.value }] }));
  return (
    <View style={{ width: SIZE, height: SIZE + EDGE }}>
      <Sink
        accessibilityLabel={ready ? t.button : t.buttonDone}
        onPress={onPress}
        edgeColor={ready ? colors.tealDark : colors.goldDark}
        edge={EDGE}
        height={SIZE}
        borderRadius={radius.round}
        style={{ width: SIZE }}
        faceStyle={[styles.face, { backgroundColor: ready ? colors.teal : colors.gold }]}
      >
        <Icon name={ready ? 'review' : 'check'} size={SIZE * 0.52} color={ready ? colors.onColor : colors.goldInk} />
      </Sink>
      {ready && (
        <View pointerEvents="none" style={styles.badge}>
          <Animated.View style={[styles.badgeHalo, haloStyle]} />
          <View style={styles.badgeDot} />
        </View>
      )}
    </View>
  );
}

type SheetProps = {
  state: Exclude<DailyReviewState, 'none'>;
  letters: readonly string[];
  color: LanternColor;
  streak: number;
  onLetter: (id: string) => void;
  onStart: () => void;
  onClose: () => void;
};

/** The sheet of the daily review: what will be reviewed, and one big button. */
export function ReviewSheet({ state, letters, color, streak, onLetter, onStart, onClose }: SheetProps) {
  const reduce = useReducedMotion();
  const shade = useSharedValue(reduce ? 1 : 0);
  const rise = useSharedValue(reduce ? 0 : 60);
  useEffect(() => {
    if (reduce) return;
    shade.value = withTiming(1, { duration: MOTION.sheetIn * 0.6, easing: Easing.out(Easing.quad) });
    rise.value = withSpring(0, POP_SPRING);
  }, [reduce, shade, rise]);
  const shadeAnim = useAnimatedStyle(() => ({ opacity: shade.value }));
  const sheetAnim = useAnimatedStyle(() => ({ opacity: shade.value, transform: [{ translateY: rise.value }] }));
  const ready = state === 'ready';
  return (
    <Animated.View style={[styles.backdrop, shadeAnim]}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel={t.close} onPress={onClose} />
      <Animated.View style={[styles.sheet, sheetAnim]} accessibilityViewIsModal>
        <Nour size={ready ? 110 : 130} color={color} streak={streak} mood={ready ? 'idle' : 'celebrate'} playKey={ready ? 0 : 1} />
        <View style={[styles.kicker, ready ? styles.kickerReady : styles.kickerDone]}>
          <Icon name={ready ? 'review' : 'check'} size={18} color={ready ? colors.onColor : colors.goldInk} />
          <AppText variant="caption" bold color={ready ? colors.onColor : colors.goldInk}>
            {t.title.toUpperCase()}
          </AppText>
        </View>
        <AppText variant="title" center accessibilityRole="header">
          {ready ? t.ready : t.done}
        </AppText>
        {ready ? (
          <View style={styles.tiles}>
            {letters.map((id) => (
              <Tile key={id} id={id} onPress={() => onLetter(id)} />
            ))}
          </View>
        ) : (
          <AppText variant="body" center color={colors.inkSoft}>
            {t.doneHint}
          </AppText>
        )}
        {ready ? (
          <>
            <BigButton size="big" variant="success" label={t.start} icon={<Icon name="review" size={30} color={colors.onColor} />} onPress={onStart} />
            <BigButton label={t.later} variant="secondary" onPress={onClose} />
          </>
        ) : (
          <BigButton size="big" variant="gold" label={t.close} onPress={onClose} />
        )}
      </Animated.View>
    </Animated.View>
  );
}

function Tile({ id, onPress }: { id: string; onPress: () => void }) {
  const letter = getLetter(id);
  return (
    <Sink
      onPress={onPress}
      edgeColor={colors.borderStrong}
      edge={5}
      height={TILE}
      borderRadius={radius.m}
      style={{ width: TILE }}
      faceStyle={styles.tileFace}
      accessibilityLabel={t.hear(letter.nameFr)}
    >
      <ArabicText size={38} style={{ lineHeight: 60 }}>
        {letter.char}
      </ArabicText>
    </Sink>
  );
}

const styles = StyleSheet.create({
  face: { alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -2, right: -2, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' },
  badgeHalo: { position: 'absolute', width: 20, height: 20, borderRadius: 10, backgroundColor: colors.gold },
  badgeDot: { width: 18, height: 18, borderRadius: 9, backgroundColor: colors.gold, borderWidth: 3, borderColor: colors.background },
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(34,35,79,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.m,
  },
  sheet: {
    width: '100%', maxWidth: 420, alignItems: 'center', gap: space.m,
    backgroundColor: colors.background, borderRadius: radius.l, padding: space.l,
    borderWidth: 3, borderColor: colors.border,
  },
  kicker: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs,
    paddingHorizontal: space.m, paddingVertical: space.xs, borderRadius: radius.round, borderWidth: 2,
  },
  kickerReady: { backgroundColor: colors.teal, borderColor: colors.tealDark },
  kickerDone: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  // Arabic reads right to left: the first letter reviewed stands on the right.
  tiles: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: space.s },
  tileFace: { backgroundColor: colors.surface, borderWidth: 3, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
