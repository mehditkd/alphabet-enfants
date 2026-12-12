import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  AppText,
  ArabicText,
  BigButton,
  colors,
  gentleHaptic,
  Icon,
  Nour,
  pathTint,
  PathNode,
  radius,
  space,
  SpeakerButton,
  tapHaptic,
  touch,
} from '../components';
import { getLesson, getUnit } from '../core/curriculum';
import { ensureActiveProfile, getDailyStatus, getSettings, lessonStars, loadLearner, type DailyStatus, type Profile } from '../core/db/repo';
import { getLetter } from '../core/letters';
import { buildPath, greeting, isPlayable, type LessonRow, type PathView, type SectionRow, type UnitRow } from '../core/path';
import { speechMultiplier } from '../core/parents';
import { dayKey } from '../core/streak';
import { fr } from '../i18n/fr';
import { useDb } from '../storage/database';
import { letterName, phrase, speechBackend, useSpeaking, voice } from '../voice';

// The child's home screen (A10): the lesson path. No menu (SPEC §1): one thing to do — touch
// the lesson that shines. Everything for adults is behind a long press at the very bottom,
// then the parental gate (A30, src/app/parents/).

const p = fr.path;
const NODE = touch.big; // 80 dp: big enough for Petits
/** Maximum horizontal swing of the zigzag (dp). */
const SWING = 92;

type Data = { profile: Profile; view: PathView; daily: DailyStatus };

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
        speechBackend.rate = speechMultiplier((await getSettings(db)).voiceRate);
        const [learner, stars, daily] = await Promise.all([
          loadLearner(db, profile.id),
          lessonStars(db, profile.id),
          getDailyStatus(db, profile.id, dayKey(now)),
        ]);
        if (alive) setData({ profile, view: buildPath(stars, learner), daily });
      })().catch((e) => console.warn('path: load failed', e));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return data;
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

function UnitBanner({ row, title, onPress }: { row: UnitRow; title: string; onPress: () => void }) {
  const locked = row.status === 'locked';
  const t = pathTint(row.tint);
  const showLetters = row.sectionId === 1 && row.letters.length <= 5;
  const state = locked ? p.unitLocked : row.status === 'done' ? p.unitDone : p.unitProgress(row.done, row.total);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${state}`}
      onPressIn={tapHaptic}
      onPress={onPress}
      style={[styles.unit, { backgroundColor: locked ? colors.surfaceSunk : t.face, borderColor: locked ? colors.border : t.edge }]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <AppText variant="body" bold color={locked ? colors.disabledInk : colors.onColor} numberOfLines={2}>
          {title}
        </AppText>
        {!locked && (
          <AppText variant="caption" color={colors.onColor} style={{ opacity: 0.9 }}>
            {row.status === 'done' ? '' : p.unitProgress(row.done, row.total)}
          </AppText>
        )}
      </View>
      {showLetters && (
        <ArabicText size={34} color={locked ? colors.disabledInk : colors.onColor} style={styles.unitLetters}>
          {row.letters.map((id) => getLetter(id).char).join(' ')}
        </ArabicText>
      )}
      {row.status === 'done' && (
        <View style={styles.unitBadge}>
          <Icon name="check" size={22} color={colors.success} />
        </View>
      )}
      {locked && <Icon name="lock" size={22} color={colors.disabledInk} />}
    </Pressable>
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
        <SpeakerButton size={56} speaking={speaking} onPress={onReplay} />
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

function TopBar({ data, speaking, onSpeaker }: { data: Data; speaking: boolean; onSpeaker: () => void }) {
  const { goal, streak } = data.daily;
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
      <SpeakerButton size={60} speaking={speaking} invite={false} onPress={onSpeaker} />
    </View>
  );
}

export default function PathScreen() {
  const data = usePathData();
  const speaking = useSpeaking();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const scrolledFor = useRef<string | undefined>(undefined);
  const swing = Math.min(SWING, (Math.min(width, 640) - NODE) / 2 - 70);

  const view = data?.view;
  const sayGreeting = useCallback(() => {
    if (view) voice.say(phrase(greeting(view)));
  }, [view]);

  // A08 (« comme Duolingo »): no automatic greeting; the path stays quiet. Silence on leave.
  useFocusEffect(
    useCallback(() => {
      setSelected(null);
      return () => void voice.stop();
    }, []),
  );

  // Touching a lesson only says its Arabic content (the letter), never a French comment.
  const sayNode = useCallback((row: LessonRow) => {
    if (row.glyph.kind === 'letter') voice.say(letterName(row.glyph.letterId));
  }, []);

  const currentY = useRef(0);
  const scrollToCurrent = useCallback(
    (animated: boolean) => scrollRef.current?.scrollTo({ y: Math.max(0, currentY.current - height * 0.35), animated }),
    [height],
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

  const onUnit = useCallback((row: UnitRow) => {
    if (row.status === 'locked') {
      gentleHaptic();
      return;
    }
    if (row.sectionId === 1 && row.letters.length <= 5) voice.say(row.letters.map(letterName));
  }, []);

  const start = useCallback((lessonId: string) => {
    voice.stop();
    router.push({ pathname: '/lecon/[id]', params: { id: lessonId } });
  }, []);

  if (!data || !view) {
    return (
      <View style={[styles.root, styles.loading]} accessibilityLabel={p.loading}>
        <Nour size={140} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <TopBar data={data} speaking={speaking} onSpeaker={sayGreeting} />
      <ScrollView
        // A new child (switched in the parent area, A30) gets a fresh path, scrolled to their lesson.
        key={data.profile.id}
        ref={scrollRef}
        accessibilityLabel={p.a11yTitle}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xxl }]}
      >
        {view.rows.map((row) => {
          if (row.type === 'section') return <SectionBanner key={row.key} row={row} />;
          if (row.type === 'unit') {
            return <UnitBanner key={row.key} row={row} title={getUnit(row.unitId).title} onPress={() => onUnit(row)} />;
          }
          const lesson = getLesson(row.lessonId);
          const x = row.offset * swing;
          const isCurrent = row.status === 'current';
          const nourLeft = row.offset > 0;
          return (
            <View
              key={row.key}
              style={styles.nodeRow}
              onLayout={
                isCurrent
                  ? (e) => {
                      currentY.current = e.nativeEvent.layout.y;
                      // Per child too: after a parent switches child (A30), scroll to that child's lesson.
                      const key = `${data.profile.id}:${row.lessonId}`;
                      if (scrolledFor.current !== key) {
                        scrolledFor.current = key;
                        requestAnimationFrame(() => scrollToCurrent(false));
                      }
                    }
                  : undefined
              }
            >
              <View style={{ transform: [{ translateX: x }], alignItems: 'center' }}>
                <PathNode
                  status={row.status}
                  glyph={row.glyph}
                  stars={row.stars}
                  tint={row.tint}
                  selected={selected === row.lessonId}
                  accessibilityLabel={p.lessonLabel(lesson.title, p.status[row.status], row.stars)}
                  onPress={() => onNode(row)}
                />
                {isCurrent && (
                  <View
                    pointerEvents="none"
                    style={[styles.nourBeside, nourLeft ? { right: NODE + 24 } : { left: NODE + 24 }]}
                  >
                    <Nour size={84} streak={data.daily.streak.current} color={data.profile.lanternColor} />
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
  unit: {
    flexDirection: 'row', alignItems: 'center', gap: space.m,
    borderRadius: radius.m, borderWidth: 2, borderBottomWidth: 6,
    paddingHorizontal: space.m, paddingVertical: space.s + 2, marginTop: space.m, marginBottom: space.m, minHeight: touch.min,
  },
  unitLetters: { writingDirection: 'rtl', lineHeight: 52 },
  unitBadge: {
    width: 34, height: 34, borderRadius: radius.round, backgroundColor: colors.surface,
    alignItems: 'center', justifyContent: 'center',
  },
  nodeRow: { alignItems: 'center', marginVertical: space.xs },
  nourBeside: { position: 'absolute', top: -2 },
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
