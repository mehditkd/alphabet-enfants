import Constants from 'expo-constants';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, colors, Icon, Nour, radius, Screen, space, tapHaptic } from '../../components';
import { Card } from '../../components/parents/ParentUI';
import {
  CREDIT_SECTIONS,
  copyrightLine,
  fontLicenceText,
  LICENCE_TEXTS,
  PACKAGES,
  pendingCount,
  shortHash,
  softwareGroups,
  type CreditEntry,
  type CreditStatus,
  type SoftwareGroup,
} from '../../core/credits';
import { fr } from '../../i18n/fr';
import { isParentAreaOpen } from '../../parents/gate';

// A32: credits and data sources, in the parent area. Adult screen, nothing spoken: where each
// piece of Alif comes from, who made it, its licence (full text readable offline) and the
// fingerprints of the data files. Structure in src/core/credits.ts, texts in fr.parents.credits.

const t = fr.parents.credits;

const STATUS_STYLE: Record<CreditStatus, { ink: string; bg: string }> = {
  ok: { ink: colors.successDark, bg: colors.successSoft },
  confirm: { ink: colors.gentleDark, bg: colors.gentleSoft },
  validate: { ink: colors.primary, bg: colors.primarySoft },
  temporary: { ink: colors.inkSoft, bg: colors.surfaceSunk },
};

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/parents');
}

export default function CreditsScreen() {
  // The gate protects every parent screen, even one reached by a link.
  useEffect(() => {
    if (!isParentAreaOpen()) router.replace('/parents');
  }, []);

  const groups = useMemo(() => softwareGroups(), []);
  const pending = pendingCount();
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen scroll>
      <View style={styles.header}>
        <Pressable accessibilityRole="button" accessibilityLabel={t.back} onPress={back} hitSlop={8} style={styles.backBtn}>
          <Icon name="arrow" size={24} color={colors.inkSoft} />
        </Pressable>
        <AppText variant="title" accessibilityRole="header" style={styles.title}>
          {t.title}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.inkSoft}>
        {t.lead}
      </AppText>

      <View style={styles.privacy}>
        <Nour size={72} streak={7} />
        <View style={styles.privacyText}>
          <AppText variant="body" bold color={colors.goldInk}>
            {t.privacyTitle}
          </AppText>
          <AppText variant="caption" color={colors.goldInk}>
            {t.privacy}
          </AppText>
        </View>
      </View>

      <AppText variant="caption" color={pending === 0 ? colors.successDark : colors.gentleDark} bold>
        {t.pending(pending)}
      </AppText>

      {CREDIT_SECTIONS.filter((s) => s.entries.length > 0).map((section) => (
        <Card key={section.id} title={t.sections[section.id]}>
          {section.entries.map((entry, i) => (
            <View key={entry.id} style={i > 0 ? styles.divided : undefined}>
              <EntryView entry={entry} />
            </View>
          ))}
        </Card>
      ))}

      <Card title={t.sections.software} lead={t.softwareLead(PACKAGES.length)}>
        {groups.map((g, i) => (
          <View key={g.text} style={i > 0 ? styles.divided : undefined}>
            <SoftwareView group={g} />
          </View>
        ))}
      </Card>

      <AppText variant="caption" color={colors.inkSoft} center>
        {t.version(version)}
      </AppText>
    </Screen>
  );
}

function StatusPill({ status }: { status: CreditStatus }) {
  const s = STATUS_STYLE[status];
  const label = t.status[status];
  return (
    <View style={[styles.pill, { backgroundColor: s.bg }]} accessible accessibilityLabel={t.statusA11y(label)}>
      {status === 'ok' ? <Icon name="check" size={14} color={s.ink} /> : null}
      <AppText variant="caption" bold color={s.ink}>
        {label}
      </AppText>
    </View>
  );
}

function EntryView({ entry }: { entry: CreditEntry }) {
  const e = t.entries[entry.id];
  const [showFiles, setShowFiles] = useState(false);
  const [showLicence, setShowLicence] = useState(false);
  const licence = entry.licenceFile ? fontLicenceText(entry.licenceFile) : undefined;
  const files = entry.files.filter((f) => f.sha256 || f.count);

  return (
    <View style={styles.entry}>
      <View style={styles.entryHead}>
        <AppText variant="body" bold style={styles.flex}>
          {e.title}
        </AppText>
        <StatusPill status={entry.status} />
      </View>
      <AppText variant="caption" bold color={colors.inkSoft}>
        {e.by}
      </AppText>
      <AppText variant="caption">{e.detail}</AppText>
      <AppText variant="caption" color={colors.inkSoft}>
        {`${t.licence} : ${e.licence}`}
      </AppText>

      {licence || files.length > 0 ? (
        <View style={styles.links}>
          {licence ? <TextButton label={showLicence ? t.hideLicence : t.readLicence} open={showLicence} onPress={() => setShowLicence((v) => !v)} /> : null}
          {files.length > 0 ? <TextButton label={showFiles ? t.hideFiles : t.files} open={showFiles} onPress={() => setShowFiles((v) => !v)} /> : null}
        </View>
      ) : null}

      {showLicence && licence ? <LicenceBox text={licence} /> : null}
      {showFiles ? (
        <View style={styles.files}>
          {files.map((f) => (
            <View key={f.path} style={styles.file}>
              <AppText variant="caption" style={styles.mono} numberOfLines={2}>
                {f.path}
              </AppText>
              <AppText variant="caption" color={colors.inkSoft} style={styles.mono}>
                {f.sha256 ? `${t.fingerprint} ${shortHash(f.sha256)}` : t.folder(f.count ?? 0)}
              </AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

function SoftwareView({ group }: { group: SoftwareGroup }) {
  const [open, setOpen] = useState(false);
  const text = LICENCE_TEXTS[group.text] ?? '';
  const holder = copyrightLine(text);
  return (
    <View style={styles.entry}>
      <View style={styles.entryHead}>
        <AppText variant="body" bold style={styles.flex}>
          {group.packages.length === 1 ? group.packages[0].name : t.packageGroup(group.packages[0].name, group.packages.length - 1)}
        </AppText>
        <View style={[styles.pill, { backgroundColor: colors.surfaceSunk }]}>
          <AppText variant="caption" bold color={colors.inkSoft}>
            {group.license}
          </AppText>
        </View>
      </View>
      {holder ? (
        <AppText variant="caption" bold color={colors.inkSoft}>
          {holder}
        </AppText>
      ) : null}
      <AppText variant="caption" style={styles.mono}>
        {group.packages.map((p) => `${p.name} ${p.version}`).join(' · ')}
      </AppText>
      <View style={styles.links}>
        <TextButton label={open ? t.hideLicence : t.readLicence} open={open} onPress={() => setOpen((v) => !v)} />
      </View>
      {open ? <LicenceBox text={text} /> : null}
    </View>
  );
}

function TextButton({ label, open, onPress }: { label: string; open: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={() => {
        tapHaptic();
        onPress();
      }}
      style={({ pressed }) => [styles.textBtn, open && styles.textBtnOpen, pressed && styles.pressed]}
    >
      <AppText variant="caption" bold color={colors.primary}>
        {label}
      </AppText>
    </Pressable>
  );
}

function LicenceBox({ text }: { text: string }) {
  return (
    <ScrollView style={styles.licence} contentContainerStyle={styles.licenceContent} nestedScrollEnabled>
      <AppText variant="caption" selectable style={styles.licenceText}>
        {text}
      </AppText>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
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
  privacy: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.m,
    padding: space.m,
    borderRadius: radius.m,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.gold,
    backgroundColor: colors.goldSoft,
  },
  privacyText: { flex: 1, gap: space.xs },
  divided: { borderTopWidth: 2, borderTopColor: colors.border, paddingTop: space.m },
  entry: { gap: space.xs },
  entryHead: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  flex: { flex: 1 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.s,
    paddingVertical: 2,
    borderRadius: radius.round,
  },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: space.s, marginTop: space.xs },
  textBtn: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: space.m,
    borderRadius: radius.s,
    backgroundColor: colors.primarySoft,
  },
  textBtnOpen: { backgroundColor: colors.surfaceSunk },
  pressed: { opacity: 0.7 },
  files: { gap: space.s, padding: space.s, borderRadius: radius.s, backgroundColor: colors.surfaceSunk },
  file: { gap: 2 },
  mono: { fontSize: 14, lineHeight: 20 },
  licence: { maxHeight: 360, borderRadius: radius.s, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.background },
  licenceContent: { padding: space.m },
  licenceText: { fontSize: 14, lineHeight: 20 },
});
