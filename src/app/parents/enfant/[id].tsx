import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { AppText, BigButton, colors, fonts, Icon, Nour, radius, Screen, space, tapHaptic, type } from '../../../components';
import { Card, ChoiceRow, ToggleRow } from '../../../components/parents/ParentUI';
import {
  createProfile,
  deleteProfile,
  getProfile,
  getSettings,
  LANTERN_COLORS,
  listProfiles,
  NAME_MAX,
  pausedDays,
  setPause,
  setSetting,
  updateProfile,
  type LanternColor,
  type Level,
} from '../../../core/db/repo';
import { LANTERN_PALETTES } from '../../../core/nour';
import { canDeleteChild, GOAL_CHOICES, LEVEL_CHOICES, pauseDays } from '../../../core/parents';
import { dayKey } from '../../../core/streak';
import { fr } from '../../../i18n/fr';
import { isParentAreaOpen } from '../../../parents/gate';
import { syncReminder } from '../../../parents/reminder';
import { useDb } from '../../../storage/database';

// One child's profile in the parent area (A30): first name, level, daily goal, lantern colour,
// streak pause, who plays now, delete. `id = nouveau` creates a profile.

const t = fr.parents.child;
const NEW = 'nouveau';

type Form = { name: string; level: Level; dailyGoal: number; lanternColor: LanternColor };
const EMPTY: Form = { name: '', level: 'petits', dailyGoal: 1, lanternColor: 'gold' };

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/parents');
}

export default function ChildScreen() {
  const db = useDb();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === NEW;
  const [form, setForm] = useState<Form | null>(isNew ? EMPTY : null);
  const [error, setError] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [paused, setPaused] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saved, setSaved] = useState(false);
  const days = pauseDays(dayKey(Date.now()));

  // The gate protects every parent screen, even one reached by a link.
  useEffect(() => {
    if (!isParentAreaOpen()) router.replace('/parents');
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [profiles, settings] = await Promise.all([listProfiles(db), getSettings(db)]);
      if (!alive) return;
      setCount(profiles.length);
      setActiveId(settings.activeChildId);
      if (isNew) return;
      const p = await getProfile(db, id);
      if (!p) return back();
      const pd = await pausedDays(db, p.id);
      if (!alive) return;
      setForm({ name: p.name, level: p.level, dailyGoal: p.dailyGoal, lanternColor: p.lanternColor });
      setPaused(new Set(pd));
    })().catch((e) => console.warn('child: load failed', e));
    return () => {
      alive = false;
    };
  }, [db, id, isNew]);

  const edit = (patch: Partial<Form>) => {
    setForm((f) => (f ? { ...f, ...patch } : f));
    setSaved(false);
    setError(null);
  };

  /** Keeps the reminder text up to date with the children's names. */
  const refreshReminder = useCallback(async () => {
    const s = await getSettings(db);
    if (!s.reminderEnabled) return;
    const names = (await listProfiles(db)).map((p) => p.name);
    await syncReminder(true, s.reminderTime, names, false);
  }, [db]);

  const save = async () => {
    if (!form) return;
    try {
      if (isNew) {
        const p = await createProfile(db, form, Date.now());
        // A new child usually wants to play right away.
        await setSetting(db, 'activeChildId', p.id);
      } else {
        await updateProfile(db, id, form);
      }
      await refreshReminder();
      if (isNew) back();
      else setSaved(true);
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      setError(code === 'name_empty' || code === 'name_too_long' ? t.errors[code] : String(code));
    }
  };

  const togglePause = async (day: string, on: boolean) => {
    if (isNew) return;
    await setPause(db, id, day, on);
    setPaused((s) => {
      const n = new Set(s);
      if (on) n.add(day);
      else n.delete(day);
      return n;
    });
  };

  const play = async () => {
    await setSetting(db, 'activeChildId', id);
    setActiveId(id);
  };

  const remove = async () => {
    await deleteProfile(db, id);
    await refreshReminder();
    back();
  };

  if (!form) {
    return (
      <Screen>
        <View style={styles.loading}>
          <Nour size={120} />
        </View>
      </Screen>
    );
  }

  const title = isNew ? t.newTitle : form.name || t.newTitle;

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} hitSlop={8} style={styles.backBtn}>
          <Icon name="arrow" size={22} color={colors.primary} />
        </Pressable>
        <AppText variant="title" numberOfLines={1} style={styles.title} accessibilityRole="header">
          {title}
        </AppText>
      </View>

      <View style={styles.preview}>
        <Nour size={130} color={form.lanternColor} mood={saved ? 'success' : 'idle'} playKey={saved ? 1 : 0} />
      </View>

      {!isNew && (
        <BigButton
          label={fr.parents.report.open}
          variant="secondary"
          onPress={() => router.push({ pathname: '/parents/progres/[id]', params: { id } })}
        />
      )}

      <Card title={t.name}>
        <TextInput
          value={form.name}
          onChangeText={(name) => edit({ name })}
          placeholder={t.namePlaceholder}
          placeholderTextColor={colors.disabledInk}
          maxLength={NAME_MAX}
          autoCapitalize="words"
          autoCorrect={false}
          accessibilityLabel={t.name}
          style={[styles.input, error && styles.inputError]}
          returnKeyType="done"
        />
        {error ? (
          <AppText variant="caption" color={colors.gentleDark} accessibilityLiveRegion="polite">
            {error}
          </AppText>
        ) : null}
      </Card>

      <Card title={t.level}>
        <ChoiceRow<Level>
          label={t.level}
          stacked
          value={form.level}
          onChange={(level) => edit({ level })}
          choices={LEVEL_CHOICES.map((l) => ({
            value: l,
            label: `${fr.parents.levels[l].title} · ${fr.parents.levels[l].ages}`,
            sub: fr.parents.levels[l].desc,
          }))}
        />
      </Card>

      <Card title={t.goal}>
        <ChoiceRow<number>
          label={t.goal}
          value={form.dailyGoal}
          onChange={(dailyGoal) => edit({ dailyGoal })}
          choices={GOAL_CHOICES.map((n) => ({ value: n, label: t.goalN(n) }))}
        />
      </Card>

      <Card title={t.lantern}>
        <View style={styles.swatches} accessibilityRole="radiogroup" accessibilityLabel={t.lantern}>
          {LANTERN_COLORS.map((c) => {
            const on = c === form.lanternColor;
            return (
              <Pressable
                key={c}
                accessibilityRole="radio"
                accessibilityLabel={t.lanternNames[c]}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  tapHaptic();
                  edit({ lanternColor: c });
                }}
                style={[styles.swatch, on && styles.swatchOn]}
              >
                <View style={[styles.swatchInner, { backgroundColor: LANTERN_PALETTES[c].metal, borderColor: LANTERN_PALETTES[c].metalLight }]}>
                  {on ? <Icon name="check" size={22} color={colors.onColor} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <BigButton label={isNew ? t.create : t.save} variant="success" onPress={() => void save()} />
      {saved ? (
        <AppText variant="caption" center color={colors.successDark} accessibilityLiveRegion="polite">
          {t.saved}
        </AppText>
      ) : null}

      {!isNew && (
        <>
          <Card title={t.pause} lead={t.pauseLead}>
            <ToggleRow label={t.pauseToday} value={paused.has(days.today)} onChange={(v) => void togglePause(days.today, v)} />
            <ToggleRow label={t.pauseTomorrow} value={paused.has(days.tomorrow)} onChange={(v) => void togglePause(days.tomorrow, v)} />
          </Card>

          {activeId === id ? (
            <View style={styles.playing}>
              <Icon name="check" size={20} color={colors.successDark} />
              <AppText variant="body" bold color={colors.successDark}>
                {t.playing}
              </AppText>
            </View>
          ) : (
            <BigButton label={t.play} variant="secondary" onPress={() => void play()} />
          )}

          {canDeleteChild(count) ? (
            confirmDelete ? (
              <Card lead={t.deleteConfirm(form.name)}>
                <BigButton label={t.deleteNo} variant="secondary" onPress={() => setConfirmDelete(false)} />
                <BigButton label={t.deleteYes} variant="secondary" onPress={() => void remove()} />
              </Card>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => setConfirmDelete(true)} style={styles.delete}>
                <AppText variant="body" center color={colors.gentleDark}>
                  {t.delete}
                </AppText>
              </Pressable>
            )
          ) : (
            <AppText variant="caption" center color={colors.inkSoft}>
              {t.cannotDelete}
            </AppText>
          )}
        </>
      )}
    </Screen>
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
  preview: { alignItems: 'center' },
  input: {
    minHeight: 56,
    borderRadius: radius.s,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.background,
    paddingHorizontal: space.m,
    fontFamily: fonts.latin,
    fontSize: type.body,
    color: colors.ink,
  },
  inputError: { borderColor: colors.gentle },
  swatches: { flexDirection: 'row', justifyContent: 'space-between' },
  swatch: { width: 48, height: 48, borderRadius: radius.round, padding: 3, borderWidth: 3, borderColor: 'transparent' },
  swatchOn: { borderColor: colors.ink },
  swatchInner: { flex: 1, borderRadius: radius.round, borderWidth: 3, alignItems: 'center', justifyContent: 'center' },
  playing: { flexDirection: 'row', gap: space.s, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  delete: { minHeight: 48, justifyContent: 'center' },
});
