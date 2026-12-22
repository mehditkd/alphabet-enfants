import { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G, Polygon, Rect } from 'react-native-svg';
import {
  burstPieces,
  CELEBRATION_TIMING,
  celebrationButtonAt,
  celebrationTileSize,
  letterAt,
  NEXT_MAX_LETTERS,
  nextAt,
  type BurstPiece,
  type Celebration,
} from '../../core/celebration';
import type { LanternColor } from '../../core/db/repo';
import { getLetter } from '../../core/letters';
import { POP_SPRING } from '../../core/motion';
import { surahNames } from '../../core/verses';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { successHaptic, tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { pathTint } from '../PathNode';
import { Sink } from '../Sink';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText, QuranText } from '../Typography';
import { useElapsed } from './LessonEnd';

type Props = {
  celebration: Celebration;
  color: LanternColor;
  haptics?: boolean;
  /** A letter tile was touched: say it (Arabic content only). */
  onLetter: (letterId: string) => void;
  onContinue: () => void;
};

const t = fr.celebration;

/** Points of a star polygon with `n` tips in a 100 × 100 box. */
function starPoints(n: number, outer: number, inner: number, cx = 50, cy = 50): string {
  const pts: string[] = [];
  for (let i = 0; i < 2 * n; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / n - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const STAR_8 = starPoints(8, 46, 36);
const STAR_8_INNER = starPoints(8, 30, 23);
const SMALL_STAR = starPoints(8, 50, 24);
const RAYS = Array.from({ length: 12 }, (_, i) => i * 30);

/** Light rays turning slowly behind the medal (still with « Réduire les animations »). */
function Rays({ size, tint }: { size: number; tint: string }) {
  const reduce = useReducedMotion();
  const turn = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    turn.value = withRepeat(withTiming(360, { duration: 24000, easing: Easing.linear }), -1, false);
  }, [reduce, turn]);
  const anim = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value}deg` }] }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, anim]} pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {RAYS.map((a, i) => (
          <Polygon key={a} points="50,50 46,0 54,0" fill={i % 2 === 0 ? colors.gold : tint} opacity={i % 2 === 0 ? 0.35 : 0.18} transform={`rotate(${a} 50 50)`} />
        ))}
      </Svg>
    </Animated.View>
  );
}

/** The medal: an eight-pointed star (khatam) in the colours of the unit, its number in the middle. */
function Medal({ size, face, edge, label, big }: { size: number; face: string; edge: string; label: string; big: boolean }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 0);
  const r = useSharedValue(reduce ? 0 : -60);
  useEffect(() => {
    if (reduce) return;
    s.value = withDelay(CELEBRATION_TIMING.medalAt, withSequence(withTiming(1.18, { duration: 260, easing: Easing.out(Easing.back(2)) }), withSpring(1, POP_SPRING)));
    r.value = withDelay(CELEBRATION_TIMING.medalAt, withSpring(0, POP_SPRING));
  }, [reduce, s, r]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }, { rotate: `${r.value}deg` }] }));
  const ring = big ? colors.gold : face;
  const ringEdge = big ? colors.goldDark : edge;
  return (
    <Animated.View style={[{ width: size, height: size }, anim]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <G transform="translate(0 4)">
          <Polygon points={STAR_8} fill={ringEdge} />
        </G>
        <Polygon points={STAR_8} fill={ring} />
        <Circle cx={50} cy={50} r={30} fill={big ? colors.goldSoft : colors.gold} />
        <Polygon points={STAR_8_INNER} fill={big ? colors.gold : colors.goldSoft} opacity={0.55} />
        <Circle cx={50} cy={50} r={19} fill={big ? colors.goldDark : edge} />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.medalLabel]} pointerEvents="none">
        <AppText bold color={colors.onColor} style={{ fontSize: Math.round(size * 0.2), lineHeight: Math.round(size * 0.26) }}>
          {label}
        </AppText>
      </View>
    </Animated.View>
  );
}

/** One piece of the geometric burst: flies out from the medal and fades. */
function Piece({ p, radius: r, tint }: { p: BurstPiece; radius: number; tint: string }) {
  const k = useSharedValue(0);
  useEffect(() => {
    k.value = withDelay(CELEBRATION_TIMING.medalAt + p.delay, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [k, p.delay]);
  const rad = (p.angle * Math.PI) / 180;
  const anim = useAnimatedStyle(() => ({
    opacity: k.value < 0.7 ? Math.min(1, k.value * 4) : Math.max(0, (1 - k.value) / 0.3),
    transform: [
      { translateX: Math.sin(rad) * r * p.distance * 2 * k.value },
      { translateY: -Math.cos(rad) * r * p.distance * 2 * k.value },
      { rotate: `${k.value * 180}deg` },
      { scale: 0.4 + k.value * 0.8 },
    ],
  }));
  const fill = p.colour === 'gold' ? colors.gold : p.colour === 'tint' ? tint : colors.goldSoft;
  return (
    <Animated.View style={[styles.piece, anim]} pointerEvents="none">
      <Svg width={22} height={22} viewBox="0 0 100 100">
        {p.shape === 'star' ? (
          <Polygon points={SMALL_STAR} fill={fill} stroke={colors.goldDark} strokeWidth={4} />
        ) : (
          <Rect x={22} y={22} width={56} height={56} rx={6} fill={fill} stroke={colors.goldDark} strokeWidth={4} transform="rotate(45 50 50)" />
        )}
      </Svg>
    </Animated.View>
  );
}

function Burst({ kind, size, tint }: { kind: Celebration['kind']; size: number; tint: string }) {
  const reduce = useReducedMotion();
  if (reduce) return null;
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
      {burstPieces(kind).map((p, i) => (
        <Piece key={i} p={p} radius={size / 2} tint={tint} />
      ))}
    </View>
  );
}

/** A letter tile: grey until its turn, then it lights up gold with a pop. Touch to hear it. */
function LetterTile({ id, index, count, size, onPress }: { id: string; index: number; count: number; size: number; onPress: () => void }) {
  const reduce = useReducedMotion();
  const at = letterAt(index, count, reduce);
  const s = useSharedValue(reduce ? 1 : 0.6);
  const o = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    s.value = withDelay(at, withSequence(withTiming(1.15, { duration: 140 }), withSpring(1, POP_SPRING)));
    o.value = withDelay(at, withTiming(1, { duration: 140 }));
  }, [at, reduce, s, o]);
  const anim = useAnimatedStyle(() => ({ opacity: 0.35 + 0.65 * o.value, transform: [{ scale: s.value }] }));
  const letter = getLetter(id);
  return (
    <Animated.View style={anim}>
      <Sink
        onPress={onPress}
        edgeColor={colors.goldDark}
        edge={size >= 70 ? 6 : 4}
        height={size}
        borderRadius={size >= 70 ? radius.l : radius.m}
        style={{ width: size }}
        faceStyle={[styles.tileFace, { backgroundColor: colors.goldSoft, borderColor: colors.gold }]}
        accessibilityLabel={t.hear(letter.nameFr)}
      >
        <ArabicText size={Math.round(size * 0.56)} style={{ lineHeight: Math.round(size * 0.92) }}>
          {letter.char}
        </ArabicText>
      </Sink>
    </Animated.View>
  );
}

/** Rises from below once, `delay` ms after the screen appears. */
function useRise(delay: number) {
  const reduce = useReducedMotion();
  const v = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) return;
    v.value = withDelay(delay, withSpring(1, POP_SPRING));
  }, [delay, reduce, v]);
  return useAnimatedStyle(() => ({ opacity: Math.min(1, v.value), transform: [{ translateY: (1 - v.value) * 30 }] }));
}

/**
 * A22 — after the lesson (and the day screen): a unit, or a whole section, is finished. A medal
 * in the colours of the unit pops out of turning light rays with a burst of stars and diamonds,
 * Nour celebrates, the letters learnt light up one by one (touch one to hear it), then the next
 * unit appears, open. No music, no sound, no spoken praise (rule 10, A08): light, movement and
 * one vibration. Everything is visual so a 4-year-old understands without reading.
 */
export function UnitCelebration({ celebration: c, color, haptics = true, onLetter, onContinue }: Props) {
  const reduce = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const count = c.letters.length;
  const until = celebrationButtonAt(count, !!c.next, reduce);
  const elapsed = useElapsed(until);
  const ready = elapsed >= until;
  const section = c.kind === 'section';
  const tint = pathTint(c.tint);
  const next = c.next ? pathTint(c.tint + 1) : undefined;
  const hero = Math.round(Math.min(width - 2 * space.m, (height < 760 ? 170 : 210) + (section ? 20 : 0)));
  const tiles = celebrationTileSize(count, width);

  // One vibration when the medal pops, a light tap when the next unit appears.
  const buzzed = useRef({ medal: false, next: false });
  useEffect(() => {
    if (!haptics) return;
    if (!buzzed.current.medal && elapsed >= CELEBRATION_TIMING.medalAt) {
      buzzed.current.medal = true;
      successHaptic();
    }
    if (c.next && !buzzed.current.next && elapsed >= nextAt(count, reduce) && !reduce) {
      buzzed.current.next = true;
      tapHaptic();
    }
  }, [elapsed, haptics, c.next, count, reduce]);

  const titleRise = useRise(CELEBRATION_TIMING.medalAt + 200);
  const lettersRise = useRise(CELEBRATION_TIMING.lettersStart - 200);
  const nextRise = useRise(nextAt(count, reduce));
  const button = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (ready && !reduce) button.value = withTiming(1, { duration: 220 });
  }, [ready, reduce, button]);
  const buttonAnim = useAnimatedStyle(() => ({ opacity: button.value, transform: [{ translateY: (1 - button.value) * 16 }] }));

  // A41: a whole surah read — the « grande fête », bigger for the very first one (Al-Fatiha).
  const surah = c.surah !== undefined ? surahNames(c.surah) : undefined;
  const title = section ? t.sectionTitle(c.sectionId) : surah ? fr.verses.surahTitle : t.unitTitle;
  const kicker = surah && c.unitNumber === 1 ? fr.verses.firstSurah : t.unitKicker(c.sectionId, c.unitNumber);
  const subtitle = section ? c.sectionTitle : c.unitTitle;
  const nextLetters = c.next?.letters.slice(0, NEXT_MAX_LETTERS) ?? [];

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom + space.m }]}>
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { width: hero, height: hero }]} accessible accessibilityLabel={t.medal(subtitle)}>
          <Rays size={hero} tint={tint.face} />
          <Burst kind={c.surah === 1 ? 'section' : c.kind} size={hero} tint={tint.face} />
          <Medal
            size={Math.round(hero * 0.66)}
            face={tint.face}
            edge={tint.edge}
            big={section}
            label={String(section ? c.sectionId : c.unitNumber)}
          />
          <View style={styles.nour} pointerEvents="none">
            <Nour mood="celebrate" playKey={1} level={4} color={color} size={Math.round(hero * 0.42)} />
          </View>
        </View>

        <Animated.View style={[styles.titles, titleRise]}>
          {!section && (
            <AppText variant="caption" bold color={colors.inkSoft} center>
              {kicker}
            </AppText>
          )}
          <AppText variant="display" center color={section ? colors.goldDark : tint.edge} accessibilityRole="header">
            {title}
          </AppText>
          <AppText variant="body" bold center color={colors.ink}>
            {subtitle}
          </AppText>
          <View style={styles.starsPill} accessible accessibilityLabel={t.stars(c.stars, c.maxStars)}>
            <Icon name="star" size={22} color={colors.goldInk} />
            <AppText variant="body" bold color={colors.goldInk}>
              {`${c.stars} / ${c.maxStars}`}
            </AppText>
          </View>
        </Animated.View>

        {surah && (
          <Animated.View style={[styles.card, styles.surahCard, lettersRise]}>
            <QuranText size={48} color={colors.goldInk} style={{ lineHeight: 86 }} numberOfLines={1}>
              {surah.ar}
            </QuranText>
          </Animated.View>
        )}

        {count > 0 && (
          <Animated.View style={[styles.card, lettersRise]}>
            <AppText variant="caption" bold color={colors.inkSoft} center>
              {section ? t.learntSection(count) : t.learnt}
            </AppText>
            <View style={[styles.grid, { maxWidth: tiles.perRow * tiles.size + (tiles.perRow - 1) * 8 }]}>
              {c.letters.map((id, i) => (
                <LetterTile key={id} id={id} index={i} count={count} size={tiles.size} onPress={() => onLetter(id)} />
              ))}
            </View>
          </Animated.View>
        )}

        {c.next && next && (
          <Animated.View style={[styles.nextCard, { backgroundColor: next.face, borderColor: next.edge }, nextRise]}>
            <View style={styles.nextHead}>
              <View style={[styles.unlock, { borderColor: next.edge }]}>
                <Icon name="check" size={22} color={next.edge} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="caption" bold color={colors.onColor}>
                  {c.next.newSection ? t.nextSection(c.next.sectionId) : t.nextUnit}
                </AppText>
                <AppText variant="body" bold color={colors.onColor} numberOfLines={2}>
                  {c.next.newSection ? c.next.sectionTitle : c.next.title}
                </AppText>
              </View>
            </View>
            {nextLetters.length > 0 && (
              <View style={styles.nextLetters}>
                {nextLetters.map((id) => (
                  <View key={id} style={styles.nextTile}>
                    <ArabicText size={30} style={{ lineHeight: 46 }}>
                      {getLetter(id).char}
                    </ArabicText>
                  </View>
                ))}
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>

      <Animated.View style={[styles.bottom, buttonAnim]} pointerEvents={ready ? 'auto' : 'none'}>
        <BigButton size="big" variant="success" label={t.continue} onPress={onContinue} disabled={!ready} />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  body: { alignItems: 'center', gap: space.m, paddingHorizontal: space.m, paddingTop: space.m, paddingBottom: space.l, width: '100%', maxWidth: 640, alignSelf: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
  hero: { alignItems: 'center', justifyContent: 'center' },
  medalLabel: { alignItems: 'center', justifyContent: 'center' },
  nour: { position: 'absolute', right: -8, bottom: -10 },
  piece: { position: 'absolute' },
  titles: { alignItems: 'center', gap: 2 },
  surahCard: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  starsPill: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: space.xs, paddingHorizontal: space.m, paddingVertical: 4,
    backgroundColor: colors.goldSoft, borderColor: colors.gold, borderWidth: 2, borderRadius: radius.round,
  },
  card: {
    alignSelf: 'stretch', backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 2, borderBottomWidth: 5,
    borderRadius: radius.m, paddingHorizontal: space.s, paddingVertical: space.s, alignItems: 'center', gap: space.s,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 },
  tileFace: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  nextCard: { alignSelf: 'stretch', borderWidth: 2, borderBottomWidth: 6, borderRadius: radius.m, padding: space.s, gap: space.s },
  nextHead: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  unlock: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.onColor, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  nextLetters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, justifyContent: 'center' },
  nextTile: { width: 52, height: 52, borderRadius: radius.s, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingHorizontal: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
