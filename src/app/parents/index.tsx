import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, BigButton, colors, Icon, Nour, radius, Screen, space, tapHaptic } from '../../components';
import { Card, ChoiceRow, ToggleRow } from '../../components/parents/ParentUI';
import { ParentGate } from '../../components/parents/ParentGate';
import {
  ensureActiveProfile,
  getDailyStatus,
  getSettings,
  listProfiles,
  setSetting,
  type DailyStatus,
  type Profile,
  type Settings,
} from '../../core/db/repo';
import { speechMultiplier, VOICE_SPEEDS, voiceSpeedOf, type VoiceSpeedId } from '../../core/parents';
import { shiftTime, timeLabel } from '../../core/reminder';
import { dayKey } from '../../core/streak';
import { fr } from '../../i18n/fr';
import { closeParentArea, isParentAreaOpen, openParentArea } from '../../parents/gate';
import { syncReminder, type ReminderStatus } from '../../parents/reminder';
import { useDb } from '../../storage/database';
import { speechBackend } from '../../voice';

// Parent area (A30), behind the parental gate: children's profiles, who plays now, settings,
// daily reminder. Reached by a long press on « Parents » at the bottom of the path.

const t = fr.parents;

type Row = { profile: Profile; daily: DailyStatus };
type Data = { rows: Row[]; settings: Settings };

function leave() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function ParentsScreen() {
  const [open, setOpen] = useState(() => isParentAreaOpen());

  useFocusEffect(
    useCallback(() => {
      setOpen(isParentAreaOpen());
    }, []),
  );

  const onOpen = useCallback(() => {
    openParentArea();
    setOpen(true);
  }, []);

  return <Screen scroll>{open ? <Hub /> : <ParentGate onOpen={onOpen} onBack={leave} />}</Screen>;
}

function Hub() {
  const db = useDb();
  const [data, setData] = useState<Data | null>(null);
  const [reminderStatus, setReminderStatus] = useState<ReminderStatus | null>(null);

  const load = useCallback(async () => {
    const now = Date.now();
    await ensureActiveProfile(db, fr.path.defaultChildName, now);
    const [profiles, settings] = await Promise.all([listProfiles(db), getSettings(db)]);
    const rows = await Promise.all(profiles.map(async (profile) => ({ profile, daily: await getDailyStatus(db, profile.id, dayKey(now)) })));
    setData({ rows, settings });
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      load().catch((e) => console.warn('parents: load failed', e));
    }, [load]),
  );

  const patch = useCallback(
    async <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setData((d) => (d ? { ...d, settings: { ...d.settings, [key]: value } } : d));
      await setSetting(db, key, value);
    },
    [db],
  );

  const names = data?.rows.map((r) => r.profile.name) ?? [];

  const setReminder = useCallback(
    async (enabled: boolean, time: string, ask: boolean) => {
      await patch('reminderEnabled', enabled);
      await patch('reminderTime', time);
      const status = await syncReminder(enabled, time, names, ask);
      setReminderStatus(status);
      if (enabled && status !== 'scheduled') await patch('reminderEnabled', false);
    },
    [patch, names],
  );

  if (!data) {
    return (
      <View style={styles.loading}>
        <Nour size={120} />
      </View>
    );
  }

  const { settings } = data;
  const speed = voiceSpeedOf(settings.voiceRate);

  return (
    <>
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {t.title}
        </AppText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.hub.lock}
          onPress={() => {
            closeParentArea();
            leave();
          }}
          hitSlop={8}
          style={styles.lock}
        >
          <Icon name="lock" size={24} color={colors.inkSoft} />
        </Pressable>
      </View>

      <Card title={t.hub.children}>
        {data.rows.map(({ profile, daily }) => (
          <ChildRow
            key={profile.id}
            profile={profile}
            daily={daily}
            active={profile.id === settings.activeChildId}
            onPlay={() => patch('activeChildId', profile.id)}
            onEdit={() => router.push({ pathname: '/parents/enfant/[id]', params: { id: profile.id } })}
          />
        ))}
        <BigButton
          label={t.hub.add}
          variant="secondary"
          onPress={() => router.push({ pathname: '/parents/enfant/[id]', params: { id: 'nouveau' } })}
        />
      </Card>

      <Card title={t.reminder.title} lead={t.reminder.lead}>
        <ToggleRow
          label={t.reminder.toggle}
          value={settings.reminderEnabled}
          onChange={(v) => void setReminder(v, settings.reminderTime, v)}
        />
        <View style={[styles.timeRow, !settings.reminderEnabled && styles.faded]}>
          <StepButton label="−" a11y={t.reminder.earlier} onPress={() => void setReminder(settings.reminderEnabled, shiftTime(settings.reminderTime, -1), false)} />
          <View style={styles.time} accessible accessibilityLabel={`${t.reminder.time} : ${timeLabel(settings.reminderTime)}`}>
            <AppText variant="caption" color={colors.inkSoft} center>
              {t.reminder.time}
            </AppText>
            <AppText variant="display" center>
              {timeLabel(settings.reminderTime)}
            </AppText>
          </View>
          <StepButton label="+" a11y={t.reminder.later} onPress={() => void setReminder(settings.reminderEnabled, shiftTime(settings.reminderTime, 1), false)} />
        </View>
        {reminderStatus && reminderStatus !== 'off' ? (
          <AppText
            variant="caption"
            accessibilityLiveRegion="polite"
            color={reminderStatus === 'scheduled' ? colors.successDark : colors.gentleDark}
          >
            {reminderStatus === 'scheduled'
              ? t.reminder.scheduled(timeLabel(settings.reminderTime))
              : reminderStatus === 'denied'
                ? t.reminder.denied
                : t.reminder.unsupported}
          </AppText>
        ) : null}
      </Card>

      <Card title={t.hub.settings}>
        <ToggleRow label={t.hub.sounds} hint={t.hub.soundsHint} value={settings.sounds} onChange={(v) => void patch('sounds', v)} />
        <ToggleRow label={t.hub.haptics} hint={t.hub.hapticsHint} value={settings.haptics} onChange={(v) => void patch('haptics', v)} />
        <ToggleRow label={t.hub.openAll} hint={t.hub.openAllHint} value={settings.openAll} onChange={(v) => void patch('openAll', v)} />
        <ToggleRow label={t.hub.speakingCheck} hint={t.hub.speakingCheckHint} value={settings.speakingCheck} onChange={(v) => void patch('speakingCheck', v)} />
        <View style={styles.block}>
          <AppText variant="body">{t.hub.voiceSpeed}</AppText>
          <AppText variant="caption" color={colors.inkSoft}>
            {t.hub.voiceSpeedHint}
          </AppText>
        </View>
        <ChoiceRow<VoiceSpeedId>
          label={t.hub.voiceSpeed}
          value={speed}
          choices={VOICE_SPEEDS.map((s) => ({ value: s.id, label: t.hub.speeds[s.id] }))}
          onChange={(id) => {
            const rate = VOICE_SPEEDS.find((s) => s.id === id)?.rate ?? settings.voiceRate;
            speechBackend.rate = speechMultiplier(rate);
            void patch('voiceRate', rate);
          }}
        />
      </Card>

      <Card title={t.hub.more}>
        <BigButton label={t.hub.programme} variant="secondary" onPress={() => router.push('/programme')} />
        <BigButton label={t.hub.charter} variant="secondary" onPress={() => router.push('/charte')} />
        <BigButton label={t.hub.credits} variant="secondary" onPress={() => router.push('/parents/credits')} />
        <BigButton label={t.hub.privacy} variant="secondary" onPress={() => router.push('/parents/confidentialite')} />
      </Card>

      <BigButton label={t.hub.backToPath} onPress={leave} />
    </>
  );
}

function ChildRow({ profile, daily, active, onPlay, onEdit }: { profile: Profile; daily: DailyStatus; active: boolean; onPlay: () => void; onEdit: () => void }) {
  const level = t.levels[profile.level].title;
  return (
    <View style={[styles.child, active && styles.childActive]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t.hub.edit(profile.name)}
        onPress={() => {
          tapHaptic();
          onEdit();
        }}
        style={({ pressed }) => [styles.childMain, pressed && styles.pressed]}
      >
        <Nour size={56} color={profile.lanternColor} streak={daily.streak.current} />
        <View style={styles.childText}>
          <AppText variant="body" bold numberOfLines={1}>
            {profile.name}
          </AppText>
          <AppText variant="caption" color={colors.inkSoft}>
            {t.hub.summary(level, profile.dailyGoal)}
          </AppText>
          <AppText variant="caption" color={colors.inkSoft}>
            {daily.pausedToday ? t.hub.paused : `${t.hub.streak(daily.streak.current)} · ${t.hub.today(daily.goal.done, daily.goal.goal)}`}
          </AppText>
        </View>
        <View style={styles.chevron}>
          <Icon name="arrow" size={20} color={colors.inkSoft} />
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          tapHaptic();
          router.push({ pathname: '/parents/progres/[id]', params: { id: profile.id } });
        }}
        style={({ pressed }) => [styles.report, pressed && styles.pressed]}
      >
        <AppText variant="body" bold color={colors.primary}>
          {t.report.openShort}
        </AppText>
        <View style={styles.chevron}>
          <Icon name="arrow" size={18} color={colors.primary} />
        </View>
      </Pressable>
      {active ? (
        <View style={styles.playing}>
          <Icon name="check" size={18} color={colors.successDark} />
          <AppText variant="caption" bold color={colors.successDark}>
            {t.hub.playing}
          </AppText>
        </View>
      ) : (
        <BigButton label={t.hub.play} variant="secondary" accessibilityHint={t.hub.playHint(profile.name)} onPress={onPlay} />
      )}
    </View>
  );
}

function StepButton({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}
    >
      <AppText variant="display" center color={colors.primary}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', paddingTop: space.xxl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  lock: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.round,
    backgroundColor: colors.surfaceSunk,
  },
  child: {
    borderRadius: radius.s,
    borderWidth: 2,
    borderColor: colors.border,
    padding: space.s,
    gap: space.s,
  },
  childActive: { borderColor: colors.success, backgroundColor: colors.successSoft },
  childMain: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 64 },
  childText: { flex: 1, gap: 2 },
  playing: { flexDirection: 'row', alignItems: 'center', gap: space.xs, alignSelf: 'center', minHeight: 32 },
  pressed: { opacity: 0.7 },
  report: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: space.s,
    borderRadius: radius.s,
    backgroundColor: colors.primarySoft,
  },
  // The arrow icon points left (towards the next letter, right-to-left): flipped to say « open ».
  chevron: { transform: [{ scaleX: -1 }] },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.s },
  faded: { opacity: 0.5 },
  time: { flex: 1 },
  step: {
    width: 64,
    height: 64,
    justifyContent: 'center',
    borderRadius: radius.m,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  block: { gap: 2 },
});
