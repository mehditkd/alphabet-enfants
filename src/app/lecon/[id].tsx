import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, ArabicText, BigButton, colors, Icon, Nour, radius, Screen, space, tapHaptic } from '../../components';
import { allLessons, getUnit } from '../../core/curriculum';
import { getLetter } from '../../core/letters';
import { fr } from '../../i18n/fr';
import { letterName, phrase, voice } from '../../voice';

// Placeholder lesson screen, opened from the path (A10). The lesson engine (A11) replaces it.
// Until then the child can look at and listen to the lesson's letters, then go back.

export default function LessonPlaceholder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = allLessons().find((l) => l.id === id);
  const letters = lesson ? (lesson.newLetters.length ? lesson.newLetters : getUnit(lesson.unitId).letters.slice(0, 6)) : [];

  useEffect(() => {
    voice.say(phrase('lesson.soon'));
    return () => {
      voice.stop();
    };
  }, [id]);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen style={styles.root}>
      <View style={styles.center}>
        <Nour size={150} mood="success" />
      </View>
      {lesson && (
        <AppText variant="title" center>
          {lesson.title}
        </AppText>
      )}
      <View style={styles.letters}>
        {letters.map((lid) => (
          <Pressable
            key={lid}
            accessibilityRole="button"
            accessibilityLabel={getLetter(lid).nameFr}
            onPressIn={tapHaptic}
            onPress={() => voice.say(letterName(lid))}
            style={styles.card}
          >
            <ArabicText size={56}>{getLetter(lid).char}</ArabicText>
          </Pressable>
        ))}
      </View>
      <AppText variant="body" center color={colors.inkSoft}>
        {fr.lessonScreen.soon}
      </AppText>
      <BigButton
        size="big"
        label={fr.lessonScreen.back}
        icon={<Icon name="arrow" size={26} color={colors.onColor} />}
        onPress={back}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  root: { justifyContent: 'center', alignItems: 'stretch' },
  center: { alignItems: 'center' },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.m },
  card: {
    width: 96, height: 96, borderRadius: radius.m, backgroundColor: colors.surface,
    borderWidth: 2, borderColor: colors.border, borderBottomWidth: 6, alignItems: 'center', justifyContent: 'center',
  },
});
