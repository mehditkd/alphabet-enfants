import { Pressable, StyleSheet, View } from 'react-native';
import type { LanternColor } from '../../core/db/repo';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { Nour } from '../Nour';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

type Props = { color: LanternColor; onStay: () => void; onQuit: () => void };

/**
 * "On s'arrête ?" — asked before leaving a lesson, so a child who touched the back arrow by
 * mistake loses nothing. Staying is the big button; touching outside also stays.
 */
export function QuitSheet({ color, onStay, onQuit }: Props) {
  const t = fr.lessonScreen;
  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} accessibilityLabel={t.keepGoing} onPress={onStay} />
      <View style={styles.sheet} accessibilityViewIsModal>
        <Nour size={130} color={color} mood="gentle" />
        <AppText variant="title" center>
          {t.quitTitle}
        </AppText>
        <BigButton size="big" label={t.keepGoing} onPress={onStay} />
        <BigButton label={t.stop} variant="secondary" onPress={onQuit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(34,35,79,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.m,
  },
  sheet: {
    width: '100%', maxWidth: 420, alignItems: 'center', gap: space.m,
    backgroundColor: colors.background, borderRadius: radius.l, padding: space.l,
    borderWidth: 3, borderColor: colors.border,
  },
});
