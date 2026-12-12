import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { BigButton, colors, fonts } from '../components';
import { fr } from '../i18n/fr';
import { LETTERS } from '../core/letters';
import { letterName, voice } from '../voice';

// Starting point only: the lesson path (T10) replaces this screen.
export default function Home() {
  return (
    <View style={styles.root}>
      <Text style={styles.title}>Alif</Text>
      <FlatList
        data={LETTERS}
        numColumns={4}
        keyExtractor={(l) => l.id}
        contentContainerStyle={{ gap: 12, padding: 16 }}
        columnWrapperStyle={{ gap: 12 }}
        renderItem={({ item }) => (
          <Pressable
            style={styles.tile}
            accessibilityLabel={item.nameFr}
            onPress={() => voice.say(letterName(item.id))}
          >
            <Text style={styles.letter}>{item.char}</Text>
            <Text style={styles.name}>{item.nameFr}</Text>
          </Pressable>
        )}
      />
      <View style={styles.footer}>
        <BigButton label={fr.home.charter} variant="secondary" onPress={() => router.push('/charte')} />
        <BigButton label={fr.curriculum.review.link} variant="secondary" onPress={() => router.push('/programme')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background, paddingTop: 60 },
  title: { fontSize: 34, fontFamily: fonts.latinBold, color: colors.primary, textAlign: 'center' },
  tile: { flex: 1, aspectRatio: 1, borderRadius: 20, backgroundColor: '#fffaf0', borderWidth: 3, borderColor: '#eadfc6', alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 40, lineHeight: 64, fontFamily: fonts.arabic, color: colors.ink },
  name: { fontSize: 13, fontFamily: fonts.latin, color: colors.inkSoft },
  footer: { padding: 16, paddingBottom: 32, gap: 12 },
});
