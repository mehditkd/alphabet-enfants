import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, colors, gentleHaptic, Icon, Nour, radius, space, SpeakerButton, successHaptic, tapHaptic, touch } from '../components';
import { LetterHouse } from '../components/house/LetterHouse';
import { TreasureArt } from '../components/house/TreasureArt';
import { Sink } from '../components/Sink';
import { allLessons } from '../core/curriculum';
import {
  ensureActiveProfile,
  getSettings,
  getStreak,
  lessonStars,
  loadHouse,
  markInstructionsHeard,
  markTreasuresSeen,
  saveHouse,
  seenTreasures,
  treasureProgress,
  type Profile,
} from '../core/db/repo';
import { SPOKEN_INSTRUCTION_TIMES } from '../core/lesson';
import { dayKey } from '../core/streak';
import {
  cleanPlacement,
  getSlot,
  houseLetters,
  missingFor,
  nextSlot,
  placeTreasure,
  slotOf,
  startSlot,
  treasureName,
  unlockedTreasures,
  unplaced,
  unseenTreasures,
  upcoming,
  type Placement,
  type SlotId,
  type Treasure,
  type TreasureKind,
  type TreasureProgress,
} from '../core/treasures';
import { fr } from '../i18n/fr';
import { useDb } from '../storage/database';
import { letterName, phrase, useSpeaking, voice } from '../voice';

// A21 — The child's house of letters. One thing to do: touch a treasure, it goes to the place
// that glows (the first empty one, or the place the child touched). Touching it again takes it
// back. Nothing is bought, nothing can be lost. Petits hear the instruction the first times
// only (A08); the speaker replays it. No music, no decorative sound (rule 10): light, movement
// and a light vibration.

const h = fr.house;

type Data = {
  profile: Profile;
  progress: TreasureProgress;
  owned: Treasure[];
  placement: Placement;
  /** Treasures the child had never seen when the house opened: they wear « Nouveau ». */
  fresh: Set<string>;
  letters: string[];
  streak: number;
  /** Petits hear the instruction on their first visits. */
  speak: boolean;
};

function useHouseData(prefer: string | undefined) {
  const db = useDb();
  const [data, setData] = useState<Data | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const now = Date.now();
        const today = dayKey(now);
        const profile = await ensureActiveProfile(db, fr.path.defaultChildName, now);
        const [progress, raw, seen, stars, settings, streak] = await Promise.all([
          treasureProgress(db, profile.id, today),
          loadHouse(db, profile.id),
          seenTreasures(db, profile.id),
          lessonStars(db, profile.id),
          getSettings(db),
          getStreak(db, profile.id, today),
        ]);
        const owned = unlockedTreasures(progress);
        const placement = cleanPlacement(raw, new Set(owned.map((t) => t.id)));
        const fresh = new Set(unseenTreasures(owned, seen).map((t) => t.id));
        if (prefer && owned.some((t) => t.id === prefer)) fresh.add(prefer);
        const heard = settings.spokenInstructions[`${profile.id}:house`] ?? 0;
        const speak = profile.level === 'petits' && heard < SPOKEN_INSTRUCTION_TIMES && owned.length > 0;
        if (!alive) return;
        setData({
          profile, progress, owned, placement, fresh, streak: streak.current, speak,
          letters: houseLetters(allLessons(), new Set(stars.keys())),
        });
        await markTreasuresSeen(db, profile.id, owned.map((t) => t.id), now);
        if (speak) await markInstructionsHeard(db, profile.id, ['house']);
      })().catch((e) => console.warn('house: load failed', e));
      return () => {
        alive = false;
      };
    }, [db, prefer]),
  );
  return data;
}

/** A small gold « Nouveau » tag that bobs above a treasure the child has never seen. */
function NewTag() {
  const reduce = useReducedMotion();
  const y = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    y.value = withRepeat(withSequence(withTiming(-5, { duration: 420, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 420, easing: Easing.in(Easing.quad) })), -1);
    return () => cancelAnimation(y);
  }, [reduce, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return (
    <Animated.View pointerEvents="none" style={[styles.newTag, style]}>
      <AppText variant="caption" bold color={colors.goldInk} style={styles.newTagText}>
        {h.nouveau}
      </AppText>
    </Animated.View>
  );
}

const CARD_W = 92;

function TrayItem({ t, here, elsewhere, fresh, onPress }: { t: Treasure; here: boolean; elsewhere: boolean; fresh: boolean; onPress: () => void }) {
  const lantern = t.kind === 'lantern';
  const height = lantern ? 118 : 104;
  const state = here ? h.treasureHere : elsewhere ? h.treasureElsewhere : undefined;
  return (
    <View style={styles.trayCell}>
      <Sink
        accessibilityLabel={state ? `${treasureName(t)}, ${state}` : treasureName(t)}
        accessibilityHint={here ? undefined : h.treasureHint}
        accessibilityState={{ selected: here }}
        onPress={onPress}
        edgeColor={here ? colors.goldDark : colors.borderStrong}
        height={height}
        borderRadius={radius.m}
        style={{ width: CARD_W }}
        faceStyle={[styles.card, here && styles.cardHere]}
      >
        <View style={{ opacity: elsewhere ? 0.45 : 1 }}>
          <TreasureArt treasure={t} size={lantern ? 60 : 72} />
        </View>
        {(here || elsewhere) && (
          <View style={[styles.badge, here ? styles.badgeHere : styles.badgeElsewhere]}>
            <Icon name={here ? 'check' : 'house'} size={18} color={here ? colors.onColor : colors.inkSoft} />
          </View>
        )}
      </Sink>
      {fresh && <NewTag />}
    </View>
  );
}

function LockedItem({ t, progress }: { t: Treasure; progress: TreasureProgress }) {
  const left = missingFor(t, progress);
  const label = t.unlock.by === 'stars' ? h.lockedStars(left) : h.lockedDays(left);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={gentleHaptic} style={styles.trayCell}>
      <View style={[styles.card, styles.cardLocked, { height: t.kind === 'lantern' ? 118 : 104, width: CARD_W }]}>
        <TreasureArt treasure={t} locked size={t.kind === 'lantern' ? 52 : 62} />
        <View style={styles.lockRow}>
          <Icon name={t.unlock.by === 'stars' ? 'star' : 'sun'} size={18} color={colors.goldDark} />
          <AppText variant="caption" bold color={colors.inkSoft}>
            {String(left)}
          </AppText>
        </View>
      </View>
    </Pressable>
  );
}

export default function HouseScreen() {
  const { new: prefer } = useLocalSearchParams<{ new?: string }>();
  const data = useHouseData(prefer);
  const db = useDb();
  const speaking = useSpeaking();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [placement, setPlacement] = useState<Placement>({});
  const [selected, setSelected] = useState<SlotId | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());
  const trayRef = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (!data) return;
    setPlacement(data.placement);
    setSelected(startSlot(data.placement, data.owned, prefer));
    if (data.speak) {
      const id = setTimeout(() => voice.say(phrase('house.touch')), 350);
      return () => clearTimeout(id);
    }
  }, [data, prefer]);

  useFocusEffect(useCallback(() => () => void voice.stop(), []));

  const back = useCallback(() => {
    voice.stop();
    saving.current.then(() => (router.canGoBack() ? router.back() : router.replace('/')));
  }, []);

  const onSlot = useCallback((slot: SlotId) => {
    tapHaptic();
    setSelected(slot);
    trayRef.current?.scrollTo({ x: 0, animated: false });
  }, []);

  const onTreasure = useCallback(
    (t: Treasure) => {
      if (!data || !selected) return;
      const owned = new Set(data.owned.map((o) => o.id));
      const r = placeTreasure(placement, selected, t.id, owned);
      if (r.action === 'none') return;
      if (r.action === 'removed') tapHaptic();
      else successHaptic();
      setPlacement(r.placement);
      // Put in an empty place: the next empty place of the same kind glows, if something waits.
      if (r.action === 'placed' && unplaced(r.placement, data.owned, t.kind).length > 0) setSelected(nextSlot(r.placement, selected));
      const childId = data.profile.id;
      const snapshot = r.placement;
      saving.current = saving.current.then(() => saveHouse(db, childId, snapshot)).catch((e) => console.warn('house: save failed', e));
    },
    [data, selected, placement, db],
  );

  if (!data) {
    return (
      <View style={[styles.root, styles.centered]} accessibilityLabel={fr.path.loading}>
        <Nour size={140} />
      </View>
    );
  }

  const kind: TreasureKind = (selected && getSlot(selected)?.kind) || 'motif';
  // Newest first: a treasure just won is the first card the child sees.
  const mine = data.owned.filter((t) => t.kind === kind).reverse();
  const next = upcoming(kind, data.progress, 2);
  const houseWidth = Math.min(width, 560) - 2 * space.m;
  const petits = data.profile.level === 'petits';

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Sink
          accessibilityLabel={h.back}
          onPress={back}
          edgeColor={colors.borderStrong}
          height={touch.min}
          borderRadius={radius.round}
          style={{ width: touch.min }}
          faceStyle={styles.backFace}
        >
          <Icon name="arrow" size={30} color={colors.primary} />
        </Sink>
        <AppText variant="title" accessibilityRole="header" style={styles.title} numberOfLines={1}>
          {h.title}
        </AppText>
        <SpeakerButton size={touch.min} speaking={speaking} invite={false} onPress={() => voice.say(phrase('house.touch'))} />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: space.l }]} accessibilityLabel={h.a11yTitle}>
        <LetterHouse
          width={houseWidth}
          placement={placement}
          selected={selected}
          letters={data.letters}
          streak={data.streak}
          color={data.profile.lanternColor}
          onSlot={onSlot}
          onLetter={(id) => voice.say(letterName(id))}
        />
      </ScrollView>

      <View style={[styles.tray, { paddingBottom: insets.bottom + space.s }]}>
        {data.owned.length === 0 ? (
          <AppText variant="body" bold center color={colors.inkSoft} style={styles.trayTitle}>
            {h.empty}
          </AppText>
        ) : (
          <View style={styles.trayHead}>
            <Icon name={kind === 'lantern' ? 'sun' : 'star'} size={22} color={colors.goldDark} />
            <AppText variant={petits ? 'body' : 'caption'} bold color={colors.inkSoft} numberOfLines={1} style={{ flexShrink: 1 }}>
              {petits ? (kind === 'lantern' ? h.hintLantern : h.hintMotif) : h.hint}
            </AppText>
          </View>
        )}
        <ScrollView ref={trayRef} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.trayRow}>
          {mine.map((t) => {
            const at = slotOf(placement, t.id);
            return (
              <TrayItem
                key={t.id}
                t={t}
                here={!!at && at === selected}
                elsewhere={!!at && at !== selected}
                fresh={data.fresh.has(t.id) && !at}
                onPress={() => onTreasure(t)}
              />
            );
          })}
          {next.map((t) => (
            <LockedItem key={t.id} t={t} progress={data.progress} />
          ))}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  centered: { alignItems: 'center', justifyContent: 'center' },
  top: {
    flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m, paddingVertical: space.xs,
    width: '100%', maxWidth: 640, alignSelf: 'center',
  },
  backFace: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 2,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  title: { flex: 1, textAlign: 'center' },
  content: { paddingHorizontal: space.m, paddingTop: space.xs, alignItems: 'center' },
  tray: {
    borderTopWidth: 2, borderTopColor: colors.border, backgroundColor: colors.surface, paddingTop: space.s, gap: space.xs,
  },
  trayHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs, paddingHorizontal: space.m },
  trayTitle: { paddingHorizontal: space.m },
  trayRow: { paddingHorizontal: space.m, paddingTop: space.m, gap: space.s, alignItems: 'flex-end', minHeight: touch.big },
  trayCell: { paddingTop: 4 },
  card: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.m, borderWidth: 2,
    borderColor: colors.border, backgroundColor: colors.surface,
  },
  cardHere: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  cardLocked: { flex: 0, backgroundColor: colors.surfaceSunk, borderStyle: 'dashed', gap: 2 },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  badge: {
    position: 'absolute', top: 4, right: 4, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center',
  },
  badgeHere: { backgroundColor: colors.success },
  badgeElsewhere: { backgroundColor: colors.surfaceSunk, borderWidth: 1, borderColor: colors.border },
  newTag: {
    position: 'absolute', top: -10, alignSelf: 'center', backgroundColor: colors.gold, borderRadius: radius.round,
    paddingHorizontal: space.s, borderWidth: 2, borderColor: colors.goldDark,
  },
  newTagText: { fontSize: 13, lineHeight: 17 },
});
