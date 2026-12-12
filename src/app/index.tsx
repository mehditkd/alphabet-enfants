import * as Speech from 'expo-speech';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { LETTERS } from '../core/letters';
import { curriculumFr } from '../i18n/curriculum.fr';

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
            onPress={() => Speech.speak(item.nameAr, { language: 'ar-SA', rate: 0.8 })}
          >
            <Text style={styles.letter}>{item.char}</Text>
            <Text style={styles.name}>{item.nameFr}</Text>
          </Pressable>
        )}
      />
      <Link href="/programme" style={styles.link}>{curriculumFr.review.link}</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fbf3e2', paddingTop: 60 },
  title: { fontSize: 34, fontWeight: '800', color: '#2f3290', textAlign: 'center' },
  tile: { flex: 1, aspectRatio: 1, borderRadius: 20, backgroundColor: '#fffaf0', borderWidth: 3, borderColor: '#eadfc6', alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 40, color: '#22234f' },
  name: { fontSize: 12, color: '#6b6a8c' },
  link: { fontSize: 15, color: '#2f3290', textAlign: 'center', padding: 16, textDecorationLine: 'underline' },
});
