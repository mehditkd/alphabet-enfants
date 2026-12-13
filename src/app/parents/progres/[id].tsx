import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, ArabicText, colors, Icon, Nour, radius, Screen, space, tapHaptic } from '../../../components';
import { Card, ChoiceRow } from '../../../components/parents/ParentUI';
import { getProfile, lessonCount, lessonsBetween, loadLearner, pausedDays, type Profile } from '../../../core/db/repo';
import { getLetter } from '../../../core/letters';
import type { Learner } from '../../../core/mastery';
import {
  adviceText,
  buildReport,
  daysAgo,
  letterLabel,
  minutesOf,
  weekLabel,
  weekOf,
  type ConfusionPair,
  type LetterProgress,
  type LetterStatus,
  type Report,
  type WeekStats,
} from '../../../core/report';
import { dayKey, type DayKey } from '../../../core/streak';
import { fr } from '../../../i18n/fr';
import { useParentGuard } from '../../../parents/useParentGuard';
import { useDb } from '../../../storage/database';

// A31: one child's progress and weekly report, in the parent area. Adult screen: calm, dense,
// nothing spoken. Everything is computed on the phone (src/core/report.ts).

const t = fr.parents.report;

type Loaded = {
  profile: Profile;
  learner: Learner;
  lessons: Awaited<ReturnType<typeof lessonsBetween>>;
  lessonsEver: number;
  paused: DayKey[];
  today: DayKey;
  now: number;
};

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/parents');
}

const STATUS_COLORS: Record<LetterStatus, { face: string; edge: string; ink: string }> = {
  mastered: {
    face: colors.successSoft,
    edge: colors.success,
    ink: colors.successDark,
  },
  learning: { face: colors.goldSoft, edge: colors.gold, ink: colors.goldInk },
  notYet: {
    face: colors.surfaceSunk,
    edge: colors.border,
    ink: colors.disabledInk,
  },
};

const duration = (ms: number) => t.duration(minutesOf(ms));

export default function ReportScreen() {
  const allowed = useParentGuard();
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState<Loaded | null>(null);
  const [offset, setOffset] = useState<0 | -1>(0);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    (async () => {
      const now = Date.now();
      const today = dayKey(now);
      const profile = await getProfile(db, id);
      if (!profile) return back();
      // Last week's previous week too, for the comparison line.
      const from = weekOf(today, -2).from;
      const [learner, lessons, lessonsEver, paused] = await Promise.all([
        loadLearner(db, id),
        lessonsBetween(db, id, from, weekOf(today).to),
        lessonCount(db, id),
        pausedDays(db, id),
      ]);
      if (alive) setData({ profile, learner, lessons, lessonsEver, paused, today, now });
    })().catch((e) => console.warn('report: load failed', e));
    return () => {
      alive = false;
    };
  }, [allowed, db, id]);

  const report: Report | null = useMemo(
    () =>
      data
        ? buildReport({
            learner: data.learner,
            lessons: data.lessons,
            lessonsEver: data.lessonsEver,
            paused: data.paused,
            dailyGoal: data.profile.dailyGoal,
            today: data.today,
            now: data.now,
            offset,
          })
        : null,
    [data, offset],
  );

  if (!allowed) return <Screen>{null}</Screen>;

  if (!data || !report) {
    return (
      <Screen>
        <View style={styles.loading}>
          <Nour size={120} />
        </View>
      </Screen>
    );
  }

  const chosen = selected ? (report.letters.letters.find((l) => l.id === selected) ?? null) : null;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} hitSlop={8} style={styles.backBtn}>
          <Icon name="arrow" size={22} color={colors.primary} />
        </Pressable>
        <AppText variant="title" numberOfLines={2} style={styles.title} accessibilityRole="header">
          {t.title(data.profile.name)}
        </AppText>
      </View>

      <ChoiceRow<0 | -1>
        label={t.weekChoice}
        value={offset}
        onChange={setOffset}
        choices={[
          { value: 0, label: t.weeks.this },
          { value: -1, label: t.weeks.last },
        ]}
      />

      <WeekCard stats={report.week} previous={report.previous} today={data.today} current={offset === 0} />

      <View style={styles.advice} accessible accessibilityLabel={`${t.adviceTitle}. ${adviceText(report.advice)}`}>
        <Nour size={64} color={data.profile.lanternColor} />
        <View style={styles.adviceText}>
          <AppText variant="body" bold color={colors.goldInk}>
            {t.adviceTitle}
          </AppText>
          <AppText variant="body" color={colors.ink}>
            {adviceText(report.advice)}
          </AppText>
        </View>
      </View>

      <Card title={t.lettersTitle} lead={t.lettersLead(report.letters.mastered, report.letters.learning)}>
        <Legend />
        <View style={styles.grid}>
          {report.letters.letters.map((l) => (
            <LetterTile
              key={l.id}
              progress={l}
              selected={l.id === selected}
              onPress={() => setSelected((s) => (s === l.id ? null : l.id))}
            />
          ))}
        </View>
        {chosen ? <LetterDetail progress={chosen} today={data.today} /> : null}
      </Card>

      <Card title={t.confusionsTitle} lead={report.confusions.length ? t.confusionsLead : undefined}>
        {report.confusions.length ? (
          report.confusions.map((c) => <ConfusionRow key={`${c.a}|${c.b}`} pair={c} />)
        ) : (
          <AppText variant="body" color={colors.inkSoft}>
            {t.noConfusion}
          </AppText>
        )}
      </Card>

      <View style={styles.privacy}>
        <Icon name="lock" size={18} color={colors.inkSoft} />
        <AppText variant="caption" color={colors.inkSoft} style={styles.privacyText}>
          {t.privacy}
        </AppText>
      </View>
    </Screen>
  );
}

// Only the last practice of each skill is kept, so letters worked are known for the current week only.
function WeekCard({ stats, previous, today, current }: { stats: WeekStats; previous: WeekStats; today: DayKey; current: boolean }) {
  const maxMs = Math.max(...stats.days.map((d) => d.ms), 1);
  return (
    <Card title={t.weekTitle} lead={weekLabel(stats.week)}>
      <View style={styles.tiles}>
        <Tile label={t.lessons} value={String(stats.lessons)} />
        <Tile label={t.time} value={stats.ms > 0 ? duration(stats.ms) : '0 min'} />
        <Tile label={t.accuracy} value={stats.accuracy === null ? t.none : `${Math.round(stats.accuracy * 100)} %`} />
      </View>

      <View style={styles.days}>
        {stats.days.map((d, i) => {
          const isToday = d.day === today;
          const future = d.day > today;
          const h = d.ms > 0 ? 12 + Math.round((d.ms / maxMs) * 56) : 0;
          return (
            <View
              key={d.day}
              style={styles.day}
              accessible
              accessibilityLabel={t.dayA11y(t.dayNames[i], d.lessons, duration(d.ms), d.paused)}
            >
              <View style={styles.barTrack}>
                {d.lessons > 0 ? (
                  <View style={[styles.bar, { height: h }]} />
                ) : d.paused ? (
                  <AppText variant="caption" color={colors.inkSoft} style={styles.pauseText}>
                    {t.pause}
                  </AppText>
                ) : (
                  <View style={[styles.emptyDot, future && styles.futureDot]} />
                )}
              </View>
              <View style={[styles.dayLetter, isToday && styles.dayLetterToday]}>
                <AppText variant="caption" bold={isToday} center color={isToday ? colors.onColor : colors.inkSoft}>
                  {t.dayLetters[i]}
                </AppText>
              </View>
            </View>
          );
        })}
      </View>

      <AppText variant="caption" color={colors.inkSoft}>
        {t.activeDays(stats.activeDays)} · {t.previous(previous.lessons, duration(previous.ms))}
      </AppText>

      {current ? (
        <View style={styles.worked}>
          <AppText variant="caption" color={colors.inkSoft}>
            {t.worked(stats.lettersWorked.length)}
          </AppText>
          {stats.lettersWorked.length ? (
            <View style={styles.workedRow}>
              {stats.lettersWorked.map((id) => (
                <ArabicText key={id} size={30} accessibilityLabel={getLetter(id).nameFr}>
                  {getLetter(id).char}
                </ArabicText>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${label} : ${value}`}>
      <AppText variant="title" center color={colors.primary} numberOfLines={1} adjustsFontSizeToFit style={styles.tileValue}>
        {value}
      </AppText>
      <AppText variant="caption" center color={colors.inkSoft}>
        {label}
      </AppText>
    </View>
  );
}

function Legend() {
  return (
    <View style={styles.legend}>
      {(['mastered', 'learning', 'notYet'] as const).map((s) => (
        <View key={s} style={styles.legendItem}>
          <View
            style={[
              styles.legendSwatch,
              {
                backgroundColor: STATUS_COLORS[s].face,
                borderColor: STATUS_COLORS[s].edge,
              },
            ]}
          />
          <AppText variant="caption" color={colors.inkSoft}>
            {t.status[s]}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function LetterTile({ progress, selected, onPress }: { progress: LetterProgress; selected: boolean; onPress: () => void }) {
  const letter = getLetter(progress.id);
  const c = STATUS_COLORS[progress.status];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.letterA11y(letter.nameFr, t.status[progress.status])}
      accessibilityState={{ selected }}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [
        styles.letter,
        {
          backgroundColor: c.face,
          borderColor: selected ? colors.primary : c.edge,
        },
        selected && styles.letterSelected,
        pressed && styles.letterPressed,
      ]}
    >
      <ArabicText size={28} color={progress.status === 'notYet' ? colors.disabledInk : colors.ink} style={styles.letterGlyph}>
        {letter.char}
      </ArabicText>
      <View style={styles.letterTrack}>
        <View
          style={[
            styles.letterFill,
            {
              width: `${Math.round(progress.level * 100)}%`,
              backgroundColor: c.edge,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

function LetterDetail({ progress, today }: { progress: LetterProgress; today: DayKey }) {
  const letter = getLetter(progress.id);
  const c = STATUS_COLORS[progress.status];
  return (
    <View style={[styles.detail, { borderColor: c.edge }]} accessibilityLiveRegion="polite">
      <View style={styles.detailHead}>
        <ArabicText size={56}>{letter.char}</ArabicText>
        <View style={styles.detailTitle}>
          <AppText variant="body" bold>
            {letter.nameFr}
          </AppText>
          <View style={[styles.badge, { backgroundColor: c.face, borderColor: c.edge }]}>
            <AppText variant="caption" bold color={c.ink}>
              {t.status[progress.status]}
            </AppText>
          </View>
        </View>
      </View>
      {progress.skills.length === 0 ? (
        <AppText variant="body" color={colors.inkSoft}>
          {t.notStarted}
        </AppText>
      ) : (
        <>
          {progress.skills.map((s) => {
            const percent = Math.round(s.p * 100);
            return (
              <View key={s.kind} style={styles.skill} accessible accessibilityLabel={t.skillA11y(t.skills[s.kind], percent, s.mastered)}>
                <View style={styles.skillHead}>
                  <AppText variant="caption">{t.skills[s.kind]}</AppText>
                  {s.mastered ? (
                    <View style={styles.skillDone}>
                      <Icon name="check" size={16} color={colors.successDark} />
                      <AppText variant="caption" bold color={colors.successDark}>
                        {t.skillMastered}
                      </AppText>
                    </View>
                  ) : null}
                </View>
                <View style={styles.skillTrack}>
                  <View
                    style={[
                      styles.skillFill,
                      {
                        width: `${Math.max(4, percent)}%`,
                        backgroundColor: s.mastered ? colors.success : colors.gold,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
          <AppText variant="caption" color={colors.inkSoft}>
            {t.lastSeen(daysAgo(progress.lastSeen, today))} · {t.skillHint}
          </AppText>
        </>
      )}
    </View>
  );
}

function ConfusionRow({ pair }: { pair: ConfusionPair }) {
  const a = getLetter(pair.a);
  const b = getLetter(pair.b);
  return (
    <View
      style={styles.confusion}
      accessible
      accessibilityLabel={t.confusionA11y(letterLabel(pair.a), letterLabel(pair.b), pair.count, pair.settled)}
    >
      <View style={styles.pair}>
        <View style={styles.pairLetter}>
          <ArabicText size={36}>{a.char}</ArabicText>
          <AppText variant="caption" color={colors.inkSoft} center>
            {a.nameFr}
          </AppText>
        </View>
        <AppText variant="title" color={colors.inkSoft}>
          ⇄
        </AppText>
        <View style={styles.pairLetter}>
          <ArabicText size={36}>{b.char}</ArabicText>
          <AppText variant="caption" color={colors.inkSoft} center>
            {b.nameFr}
          </AppText>
        </View>
      </View>
      <View style={styles.confusionInfo}>
        <AppText variant="caption" color={colors.inkSoft}>
          {t.confusionCount(pair.count)}
        </AppText>
        <View
          style={[
            styles.badge,
            pair.settled
              ? {
                  backgroundColor: colors.successSoft,
                  borderColor: colors.success,
                }
              : {
                  backgroundColor: colors.gentleSoft,
                  borderColor: colors.gentle,
                },
          ]}
        >
          <AppText variant="caption" bold color={pair.settled ? colors.successDark : colors.gentleDark}>
            {pair.settled ? t.settled : t.active}
          </AppText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  backBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.surfaceSunk,
  },
  title: { flex: 1 },
  tiles: { flexDirection: 'row', gap: space.s },
  tile: {
    flex: 1,
    paddingVertical: space.s,
    paddingHorizontal: space.xs,
    borderRadius: radius.s,
    backgroundColor: colors.background,
    borderWidth: 2,
    borderColor: colors.border,
    gap: 2,
  },
  tileValue: { fontSize: 24 },
  days: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: space.xs,
  },
  day: { flex: 1, alignItems: 'center', gap: space.xs },
  barTrack: {
    height: 68,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  bar: {
    width: 22,
    borderRadius: 8,
    backgroundColor: colors.gold,
    borderBottomWidth: 3,
    borderBottomColor: colors.goldDark,
  },
  emptyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.border,
    marginBottom: 4,
  },
  futureDot: {
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: colors.border,
  },
  pauseText: { fontSize: 12 },
  dayLetter: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayLetterToday: { backgroundColor: colors.primary },
  worked: { gap: space.xs },
  workedRow: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    columnGap: space.m,
  },
  advice: {
    flexDirection: 'row',
    gap: space.m,
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderRadius: radius.m,
    borderWidth: 2,
    borderColor: colors.gold,
    borderBottomWidth: 5,
    padding: space.m,
  },
  adviceText: { flex: 1, gap: space.xs },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: space.m },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  legendSwatch: { width: 18, height: 18, borderRadius: 6, borderWidth: 2 },
  // Arabic order: the first letter (alif) on the right.
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'center',
  },
  // Seven letters a row: the 28 letters in four rows on a 390 dp phone.
  letter: {
    width: '12.8%',
    minWidth: 38,
    height: 60,
    borderRadius: radius.s,
    borderWidth: 2,
    borderBottomWidth: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    overflow: 'hidden',
  },
  letterSelected: { borderWidth: 3, borderBottomWidth: 5 },
  letterPressed: { borderBottomWidth: 2, marginTop: 2 },
  letterGlyph: { marginTop: -4 },
  letterTrack: {
    width: '70%',
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(0,0,0,0.08)',
    overflow: 'hidden',
  },
  letterFill: { height: 5, borderRadius: 3 },
  detail: {
    borderWidth: 2,
    borderRadius: radius.s,
    padding: space.m,
    gap: space.s,
    backgroundColor: colors.background,
  },
  detailHead: { flexDirection: 'row', alignItems: 'center', gap: space.m },
  detailTitle: { flex: 1, gap: space.xs, alignItems: 'flex-start' },
  badge: {
    borderWidth: 2,
    borderRadius: radius.round,
    paddingHorizontal: space.s,
    paddingVertical: 2,
  },
  skill: { gap: 4 },
  skillHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  skillDone: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  skillTrack: {
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.surfaceSunk,
    overflow: 'hidden',
  },
  skillFill: { height: 10, borderRadius: 5 },
  confusion: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.m,
    paddingVertical: space.xs,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pair: { flexDirection: 'row-reverse', alignItems: 'center', gap: space.s },
  pairLetter: { alignItems: 'center', minWidth: 52 },
  confusionInfo: { alignItems: 'flex-end', gap: space.xs },
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.xs,
  },
  privacyText: { flexShrink: 1 },
});
