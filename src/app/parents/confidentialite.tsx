import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, colors, Icon, Nour, radius, Screen, space } from '../../components';
import { Card } from '../../components/parents/ParentUI';
import { privacySections } from '../../core/privacy';
import { fr } from '../../i18n/fr';
import { useParentGuard } from '../../parents/useParentGuard';

// A52: the privacy policy, readable offline in the parent area (Apple Kids category and
// Google Play Families both ask for one). Adult screen, nothing spoken. Same text as
// docs/CONFIDENTIALITE.md.

const t = fr.parents.privacyPolicy;

function back() {
  if (router.canGoBack()) router.back();
  else router.replace('/parents');
}

export default function PrivacyScreen() {
  const allowed = useParentGuard();
  if (!allowed) return null;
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

      <View style={styles.lead}>
        <Nour size={72} streak={7} />
        <View style={styles.flex}>
          <AppText variant="body" bold color={colors.goldInk}>
            {t.lead}
          </AppText>
        </View>
      </View>

      <Card>
        {privacySections().map((s, i) => (
          <View key={s.title} style={[styles.section, i > 0 && styles.divided]}>
            <AppText variant="body" bold accessibilityRole="header">
              {s.title}
            </AppText>
            <AppText variant="caption">{s.body}</AppText>
          </View>
        ))}
      </Card>

      <AppText variant="caption" color={colors.inkSoft} center>
        {t.updated}
      </AppText>
    </Screen>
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
  lead: {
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
  flex: { flex: 1 },
  section: { gap: space.xs },
  divided: { borderTopWidth: 2, borderTopColor: colors.border, paddingTop: space.m },
});
