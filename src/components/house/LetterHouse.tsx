import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';
import type { LanternColor } from '../../core/db/repo';
import { getLetter } from '../../core/letters';
import { POP_SPRING } from '../../core/motion';
import { getTreasure, HOUSE_SLOTS, treasureName, type HouseSlot, type Placement, type SlotId } from '../../core/treasures';
import { fr } from '../../i18n/fr';
import { Icon } from '../Icon';
import { Nour } from '../Nour';
import { colors, radius, space } from '../theme';
import { AppText, ArabicText } from '../Typography';
import { TreasureArt } from './TreasureArt';

// A21 — The child's « maison des lettres »: a house front drawn with geometry only. Three hooks
// under the roof take lanterns, six arched niches take motifs, the frieze shows the letters
// the child has learned, and Nour lights the door. The chosen place glows; touching a place
// chooses it. Treasures are put in place from the tray (src/app/maison.tsx).

const h = fr.house;

type Props = {
  width: number;
  placement: Placement;
  selected: SlotId | null;
  letters: readonly string[];
  streak: number;
  color: LanternColor;
  onSlot: (slot: SlotId) => void;
  onLetter: (letterId: string) => void;
};

/** A gold ring that breathes around the chosen place (still when animations are reduced). */
function Glow({ round }: { round: boolean }) {
  const reduce = useReducedMotion();
  const o = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    o.value = withRepeat(withSequence(withTiming(0.35, { duration: 650, easing: Easing.inOut(Easing.quad) }), withTiming(1, { duration: 650 })), -1);
    return () => cancelAnimation(o);
  }, [reduce, o]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, round ? styles.glowNiche : styles.glowHook, style]} />;
}

/** A treasure that has just been put in place pops in. */
function PopIn({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(reduce ? 1 : 0.3);
  useEffect(() => {
    if (!reduce) s.value = withSpring(1, POP_SPRING);
  }, [reduce, s]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

function Slot({ slot, n, w, placement, selected, onSlot }: { slot: HouseSlot; n: number; w: number; placement: Placement; selected: boolean; onSlot: (s: SlotId) => void }) {
  const id = placement[slot.id];
  const t = id ? getTreasure(id) : undefined;
  const lantern = slot.kind === 'lantern';
  const art = lantern ? Math.min(66, w * 0.62) : Math.min(84, w * 0.74);
  const height = lantern ? art * 1.4 + 24 : w * 1.06;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={t ? h.slotFull(slot.kind, n, treasureName(t)) : h.slotEmpty(slot.kind, n)}
      accessibilityHint={h.slotHint}
      onPress={() => onSlot(slot.id)}
      style={({ pressed }) => [{ width: w, height, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      {lantern ? (
        <View style={styles.hookWrap}>
          <View style={[styles.chain, t ? null : styles.chainEmpty]} />
          {t ? (
            <PopIn key={t.id}>
              <TreasureArt treasure={t} size={art} />
            </PopIn>
          ) : (
            <View style={[styles.hookEmpty, { width: art, height: art * 1.2 }]}>
              <Icon name="sun" size={26} color={colors.border} />
            </View>
          )}
          {selected && <Glow round={false} />}
        </View>
      ) : (
        <View style={[styles.niche, t ? styles.nicheFull : null]}>
          {t ? (
            <PopIn key={t.id}>
              <TreasureArt treasure={t} size={art} />
            </PopIn>
          ) : (
            <Icon name="star" size={30} color={colors.border} />
          )}
          {selected && <Glow round />}
        </View>
      )}
    </Pressable>
  );
}

/** Stepped crenellations along the roof, with small eight-pointed stars: pure geometry. */
function Roof({ width }: { width: number }) {
  const n = Math.max(6, Math.round(width / 34));
  const step = width / n;
  let d = `M0 26 L0 10`;
  for (let i = 0; i < n; i++) {
    const x = i * step;
    d += ` L${x + step * 0.2} 10 L${x + step * 0.2} 2 L${x + step * 0.8} 2 L${x + step * 0.8} 10 L${x + step} 10`;
  }
  d += ` L${width} 26 Z`;
  return (
    <Svg width={width} height={44} viewBox={`0 0 ${width} 44`}>
      <Path d={d} fill={colors.teal} />
      <Rect x={0} y={24} width={width} height={20} fill={colors.tealDark} />
      {Array.from({ length: n }, (_, i) => {
        const cx = (i + 0.5) * step;
        return (
          <Polygon
            key={i}
            points={`${cx},27 ${cx + 3},31 ${cx + 8},34 ${cx + 3},37 ${cx},41 ${cx - 3},37 ${cx - 8},34 ${cx - 3},31`}
            fill={colors.gold}
          />
        );
      })}
    </Svg>
  );
}

/** A little lattice window beside the door. */
function Lattice() {
  return (
    <Svg width={56} height={68} viewBox="0 0 56 68" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M4 66 L4 26 C4 14 16 6 28 2 C40 6 52 14 52 26 L52 66 Z" fill={colors.primaryDark} />
      <Path d="M10 62 L10 28 C10 19 19 12 28 9 C37 12 46 19 46 28 L46 62 Z" fill={colors.goldSoft} />
      <Path d="M28 9 L28 62 M10 34 L46 34 M10 48 L46 48 M14 22 L42 56 M42 22 L14 56" stroke={colors.primaryDark} strokeWidth={2.4} opacity={0.55} />
    </Svg>
  );
}

export function LetterHouse({ width, placement, selected, letters, streak, color, onSlot, onLetter }: Props) {
  const inner = width - 2 * space.m;
  const gap = space.s;
  const w = (inner - 2 * gap) / 3;
  const lanterns = HOUSE_SLOTS.filter((s) => s.kind === 'lantern');
  const motifs = HOUSE_SLOTS.filter((s) => s.kind === 'motif');
  const tile = Math.min(44, (inner - 6 * 4) / 7);
  return (
    <View style={[styles.house, { width }]} accessibilityLabel={h.a11yTitle}>
      <Roof width={width - 6} />
      <View style={styles.beam} />
      <View style={[styles.row, { gap, paddingHorizontal: space.m }]}>
        {lanterns.map((s, i) => (
          <Slot key={s.id} slot={s} n={i + 1} w={w} placement={placement} selected={selected === s.id} onSlot={onSlot} />
        ))}
      </View>
      <View style={[styles.wall, { gap }]}>
        {[0, 1].map((r) => (
          <View key={r} style={[styles.row, { gap }]}>
            {motifs.slice(r * 3, r * 3 + 3).map((s, i) => (
              <Slot key={s.id} slot={s} n={r * 3 + i + 1} w={w} placement={placement} selected={selected === s.id} onSlot={onSlot} />
            ))}
          </View>
        ))}
      </View>

      <View style={styles.frieze}>
        <AppText variant="caption" bold color={colors.goldInk}>
          {h.letters}
        </AppText>
        {letters.length === 0 ? (
          <AppText variant="caption" color={colors.goldInk} center>
            {h.lettersEmpty}
          </AppText>
        ) : (
          <View style={styles.tiles}>
            {letters.map((id) => {
              const l = getLetter(id);
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={l.nameFr}
                  onPress={() => onLetter(id)}
                  hitSlop={2}
                  style={({ pressed }) => [styles.tile, { width: tile, height: tile + 4, transform: [{ scale: pressed ? 0.9 : 1 }] }]}
                >
                  <ArabicText size={tile * 0.62} style={styles.tileChar}>
                    {l.char}
                  </ArabicText>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <View style={styles.ground}>
        <Lattice />
        <View style={styles.door}>
          <Nour size={92} streak={streak} color={color} />
        </View>
        <Lattice />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  house: {
    alignSelf: 'center', backgroundColor: colors.surface, borderColor: colors.borderStrong, borderWidth: 3, borderBottomWidth: 8,
    borderTopLeftRadius: radius.s, borderTopRightRadius: radius.s, borderBottomLeftRadius: radius.m, borderBottomRightRadius: radius.m,
    overflow: 'hidden', paddingBottom: 0,
  },
  beam: { height: 6, marginHorizontal: space.s, backgroundColor: colors.goldDark, borderRadius: 3, marginTop: 2 },
  row: { flexDirection: 'row', justifyContent: 'center' },
  wall: { paddingHorizontal: space.m, paddingTop: space.s },
  hookWrap: { flex: 1, alignItems: 'center', borderRadius: radius.s },
  chain: { width: 3, height: 14, backgroundColor: colors.goldDark },
  chainEmpty: { backgroundColor: colors.border },
  hookEmpty: {
    alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 3,
    borderStyle: 'dashed', borderColor: colors.border,
  },
  glowHook: { borderRadius: radius.s, borderWidth: 4, borderColor: colors.gold, backgroundColor: 'rgba(244,177,46,0.12)' },
  niche: {
    flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceSunk,
    borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: radius.s, borderBottomRightRadius: radius.s,
    borderWidth: 3, borderColor: colors.border, borderStyle: 'dashed', overflow: 'hidden',
  },
  nicheFull: { backgroundColor: colors.goldSoft, borderStyle: 'solid', borderColor: colors.border },
  glowNiche: {
    borderTopLeftRadius: 999, borderTopRightRadius: 999, borderBottomLeftRadius: radius.s, borderBottomRightRadius: radius.s,
    borderWidth: 4, borderColor: colors.gold, backgroundColor: 'rgba(244,177,46,0.14)',
  },
  frieze: {
    marginTop: space.m, marginHorizontal: space.s, paddingVertical: space.s, paddingHorizontal: space.s, gap: space.xs,
    backgroundColor: colors.goldSoft, borderRadius: radius.s, borderWidth: 2, borderColor: colors.gold, alignItems: 'center',
  },
  tiles: { flexDirection: 'row-reverse', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  tile: {
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface, borderRadius: 8,
    borderWidth: 2, borderBottomWidth: 4, borderColor: colors.goldDark,
  },
  tileChar: { textAlign: 'center' },
  ground: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: space.m, marginTop: space.m },
  door: {
    width: 116, height: 128, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primaryDark,
    borderTopLeftRadius: 58, borderTopRightRadius: 58, borderWidth: 5, borderBottomWidth: 0, borderColor: colors.goldDark,
  },
});
