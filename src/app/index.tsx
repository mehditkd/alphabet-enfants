import { router, useFocusEffect } from 'expo-router';
import { PartsMenu } from '../components/path/PartsMenu';
import { menuParts, type MenuPart } from '../core/menu';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  cancelAnimation,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  ArabicText,
  BigButton,
  colors,
  gentleHaptic,
  Icon,
  Nour,
  PathDecor,
  pathTint,
  PathNode,
  radius,
  space,
  SpeakerButton,
  tapHaptic,
  touch,
  UnitBanner,
} from '../components';
import { ReviewButton, ReviewSheet } from '../components/DailyReview';
import { Sink } from '../components/Sink';
import { CURRICULUM, getLesson, getUnit } from '../core/curriculum';
import { DAILY_REVIEW_ID, dailyReviewState, previewLetters, REVIEW_SHEET_KIND, reviewSheetSpeech, type DailyReviewState } from '../core/dailyReview';
import {
  ensureActiveProfile,
  getDailyStatus,
  getSettings,
  lessonsBetween,
  lessonStars,
  loadLearner,
  markInstructionsHeard,
  seenTreasures,
  treasureProgress,
  type DailyStatus,
  type Profile,
} from '../core/db/repo';
import { getLetter } from '../core/letters';
import { syllableSpeech } from '../core/syllables';
import {
  besideSide,
  buildPath,
  greeting,
  isPlayable,
  jumpDirection,
  ringProgress,
  type LessonRow,
  type NodeGlyph,
  type PathView,
  type SectionRow,
  type UnitRow,
  unitTapTarget,
} from '../core/path';
import { speechMultiplier } from '../core/parents';
import { dayKey } from '../core/streak';
import { unlockedTreasures, unseenTreasures } from '../core/treasures';
import { fr } from '../i18n/fr';
import { useDb } from '../storage/database';
import { letterName, phrase, speechBackend, useSpeaking, voice } from '../voice';
import { openingNames } from '../core/lesson';

// The child's home screen (A10): the lesson path. No menu (SPEC §1): one thing to do — touch
// the lesson that shines. Everything for adults is behind a long press at the very bottom,
// then the parental gate (A30, src/app/parents/).

const p = fr.path;
const NODE = touch.big; // 80 dp: big enough for Petits
/** Width of a node with its progress ring (see PathNode). */
const NODE_OUTER = NODE + 30;
/** Maximum horizontal swing of the zigzag (dp). */
const SWING = 92;
/** Nour beside the current lesson (dp), and the gap between them. */
const NOUR = 84;
const NOUR_GAP = 14;
/** Geometric motifs in the bends of the zigzag (dp). */
const DECOR = 96;

/**
 * Where Nour stood the last time each child saw the path (lesson id), for this run of the app.
 * When the child comes back from a lesson and the path points further, Nour flies from there
 * to the new lesson: the child sees that they moved forward (A09a, « Nour qui suit l'enfant »).
 */
const nourSpots = new Map<string, string>();

/** Horizontal centre of Nour next to a lesson at `offset` (dp from the middle of the path). */
function nourCenterX(offset: number, swing: number): number {
  const d = NODE_OUTER / 2 + NOUR_GAP + NOUR / 2;
  return offset * swing + (besideSide(offset) === 'left' ? -d : d);
}

/** A15: today's review (state of the top bar button, letters shown in its sheet). */
type Review = { state: DailyReviewState; letters: readonly string[] };

/** `reviewHeard`: how many times this child already heard the review sheet explained (A51).
 * `newTreasures` (A21): treasures the child owns but never saw (gold dot on the house button). */
type Data = { profile: Profile; view: PathView; daily: DailyStatus; review: Review; reviewHeard: number; newTreasures: number; parts: MenuPart[] };

/** Loads the active child's progress each time the path comes back on screen. */
function usePathData() {
  const db = useDb();
  const [data, setData] = useState<Data | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const now = Date.now();
        const profile = await ensureActiveProfile(db, p.defaultChildName, now);
        // Voice speed chosen in the parent area (A30), applied to the synthetic voice.
        const settings = await getSettings(db);
        speechBackend.rate = speechMultiplier(settings.voiceRate);
        const reviewHeard = settings.spokenInstructions[`${profile.id}:${REVIEW_SHEET_KIND}`] ?? 0;
        const today = dayKey(now);
        const [learner, stars, daily, todays, treasures, seen] = await Promise.all([
          loadLearner(db, profile.id),
          lessonStars(db, profile.id),
          getDailyStatus(db, profile.id, today),
          lessonsBetween(db, profile.id, today, today),
          treasureProgress(db, profile.id, today),
          seenTreasures(db, profile.id),
        ]);
        const newTreasures = unseenTreasures(unlockedTreasures(treasures), seen).length;
        const done = new Set(stars.keys());
        const state = dailyReviewState(learner, done, now, todays.some((r) => r.lessonId === DAILY_REVIEW_ID));
        const review: Review = { state, letters: state === 'ready' ? previewLetters(learner, done, profile.level, now) : [] };
        const opts = { openAll: settings.openAll };
        const parts = menuParts(done, learner, CURRICULUM, opts);
        if (alive) setData({ profile, view: buildPath(stars, learner, CURRICULUM, opts), daily, review, reviewHeard, newTreasures, parts });
      })().catch((e) => console.warn('path: load failed', e));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return data;
}

/** Section 1 banners show (and say) their letters; later units teach forms and signs. */
function showUnitLetters(row: UnitRow): boolean {
  return row.sectionId === 1 && row.letters.length <= 5;
}

function SectionBanner({ row }: { row: SectionRow }) {
  const s = fr.curriculum.sections[row.sectionId];
  const closed = !row.playable;
  return (
    <View
      style={[styles.section, closed && styles.sectionClosed]}
      accessibilityRole="header"
      accessibilityLabel={`${p.section(row.sectionId)} : ${s.title}${closed ? `, ${p.soon}` : ''}`}
    >
      <View style={styles.sectionLine} />
      <View style={[styles.sectionPill, closed && styles.sectionPillClosed]}>
        {closed && <Icon name="lock" size={16} color={colors.disabledInk} />}
        <AppText variant="caption" bold color={closed ? colors.disabledInk : colors.goldInk}>
          {p.section(row.sectionId)} · {s.title}
        </AppText>
      </View>
      <View style={styles.sectionLine} />
    </View>
  );
}

/** Small geometric ornament between two units: a line, three eight-pointed stars, a line. */
function UnitDivider({ locked }: { locked: boolean }) {
  const c = locked ? colors.border : colors.goldDark;
  return (
    <View style={styles.divider} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.dividerLine, { backgroundColor: c }]} />
      <Icon name="star" size={12} color={c} />
      <Icon name="star" size={18} color={locked ? colors.border : colors.gold} />
      <Icon name="star" size={12} color={c} />
      <View style={[styles.dividerLine, { backgroundColor: c }]} />
    </View>
  );
}

type Travel = { dx: number; dy: number; key: string };

/**
 * Nour next to the current lesson. With `travel`, she starts where she stood before (dx, dy
 * from here) and flies in an arc to her new place, then glows with joy.
 */
function NourBeside({ travel, streak, color }: { travel: Travel | null; streak: number; color: Profile['lanternColor'] }) {
  const reduceMotion = useReducedMotion();
  const p = useSharedValue(1);
  const [joy, setJoy] = useState(0);
  const dx = travel?.dx ?? 0;
  const dy = travel?.dy ?? 0;
  useEffect(() => {
    if (!travel || reduceMotion) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withDelay(450, withTiming(1, { duration: 950, easing: Easing.inOut(Easing.quad) }));
    const id = setTimeout(() => setJoy((n) => n + 1), 450 + 950);
    return () => clearTimeout(id);
  }, [travel, reduceMotion, p]);
  const style = useAnimatedStyle(() => {
    const t = p.value;
    const lift = Math.min(140, 50 + Math.abs(dy) * 0.25);
    return {
      transform: [{ translateX: dx * (1 - t) }, { translateY: dy * (1 - t) - lift * Math.sin(Math.PI * t) }],
    };
  });
  return (
    <Animated.View style={style}>
      <Nour size={NOUR} streak={streak} color={color} mood={joy > 0 ? 'success' : 'idle'} playKey={joy} />
    </Animated.View>
  );
}

/** Bubble under the touched lesson: what it is, and the big button to start. */
function StartBubble({ row, speaking, onReplay, onStart }: { row: LessonRow; speaking: boolean; onReplay: () => void; onStart: () => void }) {
  const lesson = getLesson(row.lessonId);
  const done = row.status === 'done';
  const t = pathTint(row.tint);
  return (
    <View style={[styles.bubble, { borderColor: done ? colors.goldDark : t.face }]}>
      <View style={[styles.bubbleTip, { borderBottomColor: done ? colors.goldDark : t.face }]} />
      <View style={styles.bubbleHead}>
        <SpeakerButton size={touch.min} speaking={speaking} onPress={onReplay} />
        <AppText variant="title" style={{ flex: 1 }} numberOfLines={2}>
          {lesson.title}
        </AppText>
      </View>
      <BigButton
        size="big"
        variant={done ? 'gold' : 'primary'}
        label={done ? p.replay : p.start}
        onPress={onStart}
      />
    </View>
  );
}

function TopBar({ data, speaking, onSpeaker, onReview, onMenu }: { data: Data; speaking: boolean; onSpeaker: () => void; onReview: () => void; onMenu: () => void }) {
  const { goal, streak } = data.daily;
  const review = data.review.state;
  return (
    <View style={styles.top}>
      <View style={styles.topStreak} accessible accessibilityLabel={p.streak(streak.current)}>
        <Nour size={58} streak={streak.current} color={data.profile.lanternColor} />
        {streak.current > 0 && (
          <AppText variant="title" color={colors.goldDark}>
            {streak.current}
          </AppText>
        )}
      </View>
      <View style={[styles.goalPill, goal.done >= goal.goal && styles.goalPillDone]} accessible accessibilityLabel={p.goal(goal.done, goal.goal)}>
        <Icon name="star" size={24} color={goal.done >= goal.goal ? colors.goldInk : colors.goldDark} />
        <AppText variant="title" color={goal.done >= goal.goal ? colors.goldInk : colors.ink}>
          {`${Math.min(goal.done, goal.goal)}/${goal.goal}`}
        </AppText>
      </View>
      <View style={styles.topRight}>
        {review !== 'none' && <ReviewButton state={review} onPress={onReview} />}
        <Sink accessibilityLabel={fr.menu.button} onPress={onMenu} edgeColor={colors.primaryDark} height={touch.min} borderRadius={radius.round} style={{ width: touch.min }} faceStyle={styles.menuFace}>
          <Icon name="menu" size={26} color={colors.onColor} />
        </Sink>
        <SpeakerButton size={touch.min} speaking={speaking} invite={false} onPress={onSpeaker} />
      </View>
    </View>
  );
}

/**
 * A21: the round house button, bottom left (the « back to my lesson » arrow is bottom right).
 * A gold dot breathes on it while a treasure waits to be seen.
 */
function HouseButton({ fresh, bottom }: { fresh: boolean; bottom: number }) {
  const reduce = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!fresh || reduce) {
      s.value = 1;
      return;
    }
    s.value = withRepeat(withSequence(withTiming(1.25, { duration: 600 }), withTiming(1, { duration: 600 })), -1);
    return () => cancelAnimation(s);
  }, [fresh, reduce, s]);
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <View style={[styles.house, { bottom }]}>
      <Sink
        accessibilityLabel={fresh ? fr.house.buttonNew : fr.house.button}
        onPress={() => {
          voice.stop();
          router.push('/maison');
        }}
        edgeColor={colors.goldDark}
        height={68}
        borderRadius={radius.round}
        style={{ width: 68 }}
        faceStyle={styles.houseFace}
      >
        <Icon name="house" size={38} color={colors.goldInk} />
      </Sink>
      {fresh && <Animated.View pointerEvents="none" style={[styles.houseDot, dot]} />}
    </View>
  );
}

/** A66: the glyph of each part's first lesson, for the menu cards. */
function partGlyphs(view: PathView): Map<number, NodeGlyph> {
  const out = new Map<number, NodeGlyph>();
  let section = 0;
  for (const row of view.rows) {
    if (row.type === 'section') section = row.sectionId;
    else if (row.type === 'lesson' && !out.has(section) && (row.glyph.kind === 'letter' || row.glyph.kind === 'syllable')) out.set(section, row.glyph);
  }
  return out;
}

export default function PathScreen() {
  const data = usePathData();
  const speaking = useSpeaking();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [travel, setTravel] = useState<Travel | null>(null);
  const [jump, setJump] = useState<'up' | 'down' | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lockedSaid, setLockedSaid] = useState<number | null>(null);
  const arrivedFor = useRef<string | undefined>(undefined);
  /** Top of each lesson row in the scroll content (dp), filled by onLayout. */
  const rowY = useRef(new Map<string, number>());
  const scrollY = useRef(0);
  const viewport = useRef(height);
  const swing = Math.min(SWING, (Math.min(width, 640) - NODE_OUTER) / 2 - 40);

  const view = data?.view;
  const sayGreeting = useCallback(() => {
    if (view) voice.say(phrase(greeting(view)));
  }, [view]);

  // A08 (« comme Duolingo »): no automatic greeting; the path stays quiet. Silence on leave.
  useFocusEffect(
    useCallback(() => {
      setSelected(null);
      setReviewOpen(false);
      return () => void voice.stop();
    }, []),
  );

  // Touching a lesson only says its Arabic content (the letter), never a French comment.
  const sayNode = useCallback((row: LessonRow) => {
    if (row.glyph.kind === 'letter') voice.say(letterName(row.glyph.letterId));
    else if (row.glyph.kind === 'opening') voice.say(openingNames(row.glyph.openingId));
    if (row.glyph.kind === 'syllable') voice.say(syllableSpeech(row.glyph.syllableId));
  }, []);

  const currentY = useCallback(() => (view?.current ? rowY.current.get(view.current) : undefined), [view]);
  const scrollToCurrent = useCallback(
    (animated: boolean) => {
      const y = currentY();
      if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - height * 0.35), animated });
    },
    [height, currentY],
  );

  /**
   * Once the current lesson's row is laid out: scroll to it and, if the child moved forward since
   * Nour was last seen, make her fly from her old place. Runs once per child and current lesson.
   */
  const arrive = useCallback(() => {
    if (!data || !view?.current) return;
    const cur = view.current;
    const y = rowY.current.get(cur);
    if (y === undefined) return;
    const key = `${data.profile.id}:${cur}`;
    if (arrivedFor.current === key) return;
    arrivedFor.current = key;
    const prev = nourSpots.get(data.profile.id);
    nourSpots.set(data.profile.id, cur);
    const curRow = view.rows[view.currentIndex] as LessonRow | undefined;
    const prevRow = view.rows.find((r): r is LessonRow => r.type === 'lesson' && r.lessonId === prev);
    const prevY = prev ? rowY.current.get(prev) : undefined;
    if (curRow && prevRow && prevY !== undefined && prev !== cur) {
      setTravel({ dx: nourCenterX(prevRow.offset, swing) - nourCenterX(curRow.offset, swing), dy: prevY - y, key });
      requestAnimationFrame(() => scrollToCurrent(true));
    } else {
      setTravel(null);
      requestAnimationFrame(() => scrollToCurrent(false));
    }
  }, [data, view, swing, scrollToCurrent]);

  // Coming back from a lesson re-renders the same rows: their layout may not change, so
  // onLayout would not fire again. Positions are kept in rowY, try as soon as data changes.
  useEffect(() => {
    arrive();
  }, [arrive]);

  const updateJump = useCallback(() => {
    const y = currentY();
    const next = y === undefined ? null : jumpDirection(scrollY.current, viewport.current, y, NODE_OUTER + 40);
    setJump((j) => (j === next ? j : next));
  }, [currentY]);

  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollY.current = e.nativeEvent.contentOffset.y;
      viewport.current = e.nativeEvent.layoutMeasurement.height;
      updateJump();
    },
    [updateJump],
  );

  const onNode = useCallback(
    (row: LessonRow) => {
      if (!isPlayable(row.status)) {
        gentleHaptic();
        setSelected(null);
        scrollToCurrent(true);
        return;
      }
      tapHaptic();
      setSelected((s) => (s === row.lessonId ? null : row.lessonId));
      sayNode(row);
    },
    [sayNode, scrollToCurrent],
  );

  const scrollToLesson = useCallback(
    (lessonId: string) => {
      const y = rowY.current.get(lessonId);
      if (y !== undefined) scrollRef.current?.scrollTo({ y: Math.max(0, y - height * 0.35), animated: true });
    },
    [height],
  );

  // A19 (reviewer follow-up 3): a unit banner always answers. Locked: soft wobble and back to
  // the lesson to play (like a locked lesson). Open or finished: go to its lesson and open the
  // « Commencer » bubble, in every section — the letters are still said when the banner shows them.
  const [wobble, setWobble] = useState<{ unitId: string; n: number } | null>(null);
  const onUnit = useCallback(
    (row: UnitRow) => {
      if (!view) return;
      const tap = unitTapTarget(view, row.unitId);
      if (tap.kind === 'locked') {
        gentleHaptic();
        setSelected(null);
        setWobble((w) => ({ unitId: row.unitId, n: (w?.n ?? 0) + 1 }));
        scrollToCurrent(true);
        return;
      }
      if (showUnitLetters(row)) voice.say(row.letters.map(letterName));
      setSelected(tap.lessonId);
      scrollToLesson(tap.lessonId);
    },
    [view, scrollToCurrent, scrollToLesson],
  );

  const start = useCallback((lessonId: string) => {
    voice.stop();
    router.push({ pathname: '/lecon/[id]', params: { id: lessonId } });
  }, []);

  // A51: Petits cannot read the sheet: Nour says what to do the first times (like A08).
  const db = useDb();
  const heardHere = useRef<{ data: Data | null; count: number }>({ data: null, count: 0 });
  const openReview = useCallback(() => {
    setSelected(null);
    setReviewOpen(true);
    if (!data) return;
    if (heardHere.current.data !== data) heardHere.current = { data, count: 0 };
    const said = reviewSheetSpeech(data.review.state, data.profile.level, data.reviewHeard + heardHere.current.count);
    if (!said) return;
    heardHere.current.count++;
    voice.say(phrase(said));
    markInstructionsHeard(db, data.profile.id, [REVIEW_SHEET_KIND]).catch((e) => console.warn('path: save failed', e));
  }, [data, db]);

  if (!data || !view) {
    return (
      <View style={[styles.root, styles.loading]} accessibilityLabel={p.loading}>
        <Nour size={140} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <TopBar data={data} speaking={speaking} onSpeaker={sayGreeting} onReview={openReview} onMenu={() => { voice.stop(); setMenuOpen(true); setLockedSaid(null); }} />
      <ScrollView
        // A new child (switched in the parent area, A30) gets a fresh path, scrolled to their lesson.
        key={data.profile.id}
        ref={scrollRef}
        accessibilityLabel={p.a11yTitle}
        onScroll={onScroll}
        scrollEventThrottle={100}
        onLayout={(e) => {
          viewport.current = e.nativeEvent.layout.height;
        }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 120 }]}
      >
        {view.rows.map((row) => {
          if (row.type === 'section') return <SectionBanner key={row.key} row={row} />;
          if (row.type === 'unit') {
            const showLetters = showUnitLetters(row);
            const title = getUnit(row.unitId).title;
            const state = row.status === 'locked' ? p.unitLocked : row.status === 'done' ? p.unitDone : p.unitProgress(row.done, row.total);
            return (
              <View key={row.key}>
                {row.number > 1 && <UnitDivider locked={row.status === 'locked'} />}
                <UnitBanner
                  kicker={`${p.section(row.sectionId)} · ${p.unit(row.number)}`}
                  title={title}
                  letters={showLetters ? row.letters.map((id) => getLetter(id).char).join(' ') : undefined}
                  status={row.status}
                  done={row.done}
                  total={row.total}
                  tint={row.tint}
                  accessibilityLabel={`${p.unit(row.number)}, ${title}, ${state}`}
                  accessibilityHint={row.status === 'locked' ? p.unitLockedHint : p.unitHint}
                  wobble={wobble?.unitId === row.unitId ? wobble.n : 0}
                  onPressIn={tapHaptic}
                  onPress={() => onUnit(row)}
                />
              </View>
            );
          }
          const lesson = getLesson(row.lessonId);
          const x = row.offset * swing;
          const isCurrent = row.status === 'current';
          const side = besideSide(row.offset);
          const t = pathTint(row.tint);
          return (
            <View
              key={row.key}
              style={[styles.nodeRow, isCurrent && styles.nodeRowCurrent]}
              onLayout={(e) => {
                rowY.current.set(row.lessonId, e.nativeEvent.layout.y);
                if (isCurrent) arrive();
              }}
            >
              {row.decor && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.decor,
                    row.decor.side === 'left' ? { right: '50%', marginRight: -x + NODE_OUTER / 2 + 12 } : { left: '50%', marginLeft: x + NODE_OUTER / 2 + 12 },
                  ]}
                >
                  <PathDecor motif={row.decor.motif} face={t.face} edge={t.edge} locked={row.status === 'locked'} size={DECOR} />
                </View>
              )}
              <View style={{ transform: [{ translateX: x }], alignItems: 'center' }}>
                <PathNode
                  status={row.status}
                  glyph={row.glyph}
                  stars={row.stars}
                  tint={row.tint}
                  selected={selected === row.lessonId}
                  progress={ringProgress(row.unitDone, row.unitTotal)}
                  tag={selected === row.lessonId ? undefined : p.here}
                  accessibilityLabel={p.lessonLabel(lesson.title, p.status[row.status], row.stars)}
                  onPress={() => onNode(row)}
                />
                {isCurrent && (
                  <View
                    pointerEvents="none"
                    style={[styles.nourBeside, side === 'left' ? { right: NODE_OUTER + NOUR_GAP } : { left: NODE_OUTER + NOUR_GAP }]}
                  >
                    <NourBeside travel={travel} streak={data.daily.streak.current} color={data.profile.lanternColor} />
                  </View>
                )}
              </View>
              {selected === row.lessonId && (
                <StartBubble
                  row={row}
                  speaking={speaking}
                  onReplay={() => sayNode(row)}
                  onStart={() => start(row.lessonId)}
                />
              )}
            </View>
          );
        })}

        <View style={styles.parents}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={p.parents}
            accessibilityHint={p.parentsHint}
            delayLongPress={1200}
            onPress={() => voice.say(phrase('path.parents'))}
            onLongPress={() => {
              voice.stop();
              router.push('/parents');
            }}
            style={styles.parentsPill}
          >
            <AppText variant="caption" color={colors.inkSoft}>
              {p.parents}
            </AppText>
          </Pressable>
        </View>
      </ScrollView>
      {jump && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={p.backToLesson}
          onPressIn={tapHaptic}
          onPress={() => scrollToCurrent(true)}
          style={[styles.jump, { bottom: insets.bottom + space.l }]}
        >
          {({ pressed }) => (
            <View style={styles.jumpEdge}>
              <View style={[styles.jumpFace, { transform: [{ translateY: pressed ? 0 : -touch.edge }, { rotate: jump === 'up' ? '90deg' : '-90deg' }] }]}>
                <Icon name="arrow" size={34} color={colors.primary} />
              </View>
            </View>
          )}
        </Pressable>
      )}
      <HouseButton fresh={data.newTreasures > 0} bottom={insets.bottom + space.l} />
      {menuOpen && (
        <PartsMenu
          parts={data.parts}
          glyphs={partGlyphs(view)}
          lockedSaid={lockedSaid}
          onLocked={setLockedSaid}
          onClose={() => setMenuOpen(false)}
          onAlphabet={() => {
            setMenuOpen(false);
            router.push('/alphabet');
          }}
          onHouse={() => {
            setMenuOpen(false);
            router.push('/maison');
          }}
          onPart={(part) => {
            setMenuOpen(false);
            if (!part.target) return;
            setSelected(part.target);
            requestAnimationFrame(() => scrollToLesson(part.target!));
          }}
        />
      )}
      {reviewOpen && data.review.state !== 'none' && (
        <ReviewSheet
          state={data.review.state}
          letters={data.review.letters}
          color={data.profile.lanternColor}
          streak={data.daily.streak.current}
          onLetter={(id) => voice.say(letterName(id))}
          onStart={() => {
            setReviewOpen(false);
            start(DAILY_REVIEW_ID);
          }}
          onClose={() => {
            voice.stop();
            setReviewOpen(false);
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  loading: { alignItems: 'center', justifyContent: 'center' },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.m,
    paddingVertical: space.xs,
    borderBottomWidth: 2,
    borderBottomColor: colors.border,
    backgroundColor: colors.background,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
  },
  topStreak: { flexDirection: 'row', alignItems: 'center', gap: 2, minWidth: 96 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  menuFace: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 2, borderColor: colors.primaryDark, backgroundColor: colors.primary },
  goal: { flexDirection: 'row', gap: space.s },
  goalPill: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.m, paddingVertical: space.xs,
    borderRadius: radius.round, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.border, borderBottomWidth: 4,
  },
  goalPillDone: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  goalDot: {
    width: 36, height: 36, borderRadius: radius.round, backgroundColor: colors.surfaceSunk,
    borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  goalDotOn: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  content: { paddingHorizontal: space.m, paddingTop: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  section: { flexDirection: 'row', alignItems: 'center', gap: space.s, marginTop: space.l, marginBottom: space.m },
  sectionClosed: { marginTop: space.s, marginBottom: space.xs },
  sectionLine: { flex: 1, height: 2, backgroundColor: colors.border },
  sectionPill: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1,
    backgroundColor: colors.goldSoft, borderRadius: radius.round, paddingHorizontal: space.m, paddingVertical: space.xs,
  },
  sectionPillClosed: { backgroundColor: colors.surfaceSunk },
  divider: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, marginTop: space.l, paddingHorizontal: space.xl },
  dividerLine: { flex: 1, height: 3, borderRadius: 2, opacity: 0.5 },
  nodeRow: { alignItems: 'center', marginVertical: space.xs },
  // Room for the « Commencer » tag bouncing above the current lesson.
  nodeRowCurrent: { marginTop: space.l + 14 },
  decor: { position: 'absolute', top: 6 },
  nourBeside: { position: 'absolute', top: 4 },
  jump: { position: 'absolute', right: space.m },
  house: { position: 'absolute', left: space.m },
  houseFace: {
    flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 2,
    borderColor: colors.goldDark, backgroundColor: colors.gold,
  },
  houseDot: {
    position: 'absolute', top: -2, right: -2, width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.primary, borderWidth: 3, borderColor: colors.surface,
  },
  jumpEdge: { width: 64, height: 64, borderRadius: radius.round, backgroundColor: colors.border, marginTop: touch.edge },
  jumpFace: {
    width: 64, height: 64, borderRadius: radius.round, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center',
  },
  bubble: {
    alignSelf: 'stretch', marginTop: space.m, marginBottom: space.s, padding: space.m, gap: space.m,
    backgroundColor: colors.surface, borderRadius: radius.l, borderWidth: 3,
  },
  bubbleTip: {
    position: 'absolute', top: -14, alignSelf: 'center', width: 0, height: 0,
    borderLeftWidth: 12, borderRightWidth: 12, borderBottomWidth: 12,
    borderLeftColor: 'transparent', borderRightColor: 'transparent',
  },
  bubbleHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  parents: { marginTop: space.xxl, alignItems: 'center', gap: space.m },
  parentsPill: {
    minHeight: 44, justifyContent: 'center', paddingHorizontal: space.l, borderRadius: radius.round,
    borderWidth: 1, borderColor: colors.border,
  },
});
