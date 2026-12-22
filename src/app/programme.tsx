import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CURRICULUM, planLesson, seededRandom, type Lesson, type Level } from '../core/curriculum';
import { getLetter } from '../core/letters';
import { isVerseId } from '../core/verses';
import { isSyllableId, syllableText } from '../core/syllables';
import { getSurah } from '../core/quran';
import { fr } from '../i18n/fr';
import { useParentGuard } from '../parents/useParentGuard';

// Review screen for Mehdi (not for children): browse the whole programme on the phone and
// open any lesson to see its exercises and answer choices. The parent space (A30) will link here.

const r = fr.curriculum.review;

/** A letter, or a syllable of section 4 (A40c). */
// A41: a verse is shown by its reference (« 1:2 »), its text is on the lesson screen.
const glyph = (id: string) => (isVerseId(id) ? id : isSyllableId(id) ? syllableText(id) : getLetter(id).char);
const chars = (ids: readonly string[]) => ids.map(glyph).join(' ');

function LessonDetail({ lesson, level }: { lesson: Lesson; level: Level }) {
  const plan = useMemo(() => planLesson(lesson, level, seededRandom(1)), [lesson, level]);
  return (
    <View style={styles.detail}>
      {plan.map((e, i) => (
        <View key={e.id} style={styles.exRow}>
          <Text style={styles.exNum}>{i + 1}</Text>
          <Text style={styles.exKind}>
            {r.kinds[e.kind]}{e.position ? ` (${r.positions[e.position]})` : ''}
          </Text>
          <Text style={styles.exAr}>{e.kind === 'assemble' ? chars(e.letters ?? []) : glyph(e.target)}</Text>
          {e.choices.length > 0 && <Text style={styles.exChoices}>{chars(e.choices)}</Text>}
        </View>
      ))}
    </View>
  );
}

export default function Programme() {
  const allowed = useParentGuard();
  return allowed ? <ProgrammeContent /> : null;
}

function ProgrammeContent() {
  const [level, setLevel] = useState<Level>('petits');
  const [open, setOpen] = useState<string | null>(null);
  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{r.title}</Text>
      <Text style={styles.note}>{r.note}</Text>
      <View style={styles.levels}>
        {(['petits', 'grands'] as const).map((l) => (
          <Pressable
            key={l}
            accessibilityRole="button"
            accessibilityState={{ selected: level === l }}
            onPress={() => setLevel(l)}
            style={[styles.levelBtn, level === l && styles.levelOn]}
          >
            <Text style={[styles.levelTxt, level === l && styles.levelTxtOn]}>{r[l]}</Text>
          </Pressable>
        ))}
      </View>
      {CURRICULUM.map((s) => (
        <View key={s.id} style={styles.section}>
          <Text style={styles.sectionTitle}>{s.id}. {s.title}</Text>
          <Text style={styles.goal}>{s.goal}{s.detail === 'skeleton' ? r.skeleton : ''}</Text>
          {s.units.map((u) => (
            <View key={u.id} style={styles.unit}>
              <Text style={styles.unitTitle}>{u.title}</Text>
              {u.letters.length > 0 && s.id <= 2 && <Text style={styles.unitAr}>{chars(u.letters)}</Text>}
              {u.muqattaat?.map((m) => (
                <Text key={`${m.ref.surah}:${m.ref.ayah}`} style={styles.ref}>
                  {getSurah(m.ref.surah).nameEn} {m.ref.surah}:{m.ref.ayah} — <Text style={styles.refAr}>{chars(m.letters)}</Text>
                </Text>
              ))}
              {u.surah !== undefined && (
                <Text style={styles.ref}>{getSurah(u.surah).nameEn} — {r.verses(getSurah(u.surah).ayahCount)}</Text>
              )}
              {u.lessons.map((l) => (
                <View key={l.id}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setOpen(open === l.id ? null : l.id)}
                    style={styles.lesson}
                  >
                    <Text style={styles.lessonTitle}>{l.title}{l.tutorial ? r.tutorial : ''}</Text>
                    <Text style={styles.lessonMeta}>{r.exercises(planLesson(l, level, seededRandom(1)).length)}</Text>
                  </Pressable>
                  {open === l.id && <LessonDetail lesson={l} level={level} />}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#fbf3e2' },
  content: { padding: 16, paddingTop: 56, paddingBottom: 48, gap: 12 },
  title: { fontSize: 30, fontWeight: '800', color: '#2f3290' },
  note: { fontSize: 15, color: '#6b6a8c' },
  levels: { flexDirection: 'row', gap: 8 },
  levelBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999, borderWidth: 2, borderColor: '#2f3290' },
  levelOn: { backgroundColor: '#2f3290' },
  levelTxt: { fontSize: 16, fontWeight: '700', color: '#2f3290' },
  levelTxtOn: { color: '#fffaf0' },
  section: { gap: 8, marginTop: 12 },
  sectionTitle: { fontSize: 22, fontWeight: '800', color: '#22234f' },
  goal: { fontSize: 14, color: '#6b6a8c' },
  unit: { backgroundColor: '#fffaf0', borderRadius: 16, borderWidth: 2, borderColor: '#eadfc6', padding: 12, gap: 6 },
  unitTitle: { fontSize: 17, fontWeight: '700', color: '#2f3290' },
  unitAr: { fontSize: 28, color: '#22234f', writingDirection: 'rtl', textAlign: 'right' },
  ref: { fontSize: 14, color: '#22234f' },
  refAr: { fontSize: 20 },
  lesson: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, paddingVertical: 6, borderTopWidth: 1, borderColor: '#eadfc6' },
  lessonTitle: { fontSize: 15, color: '#22234f', flexShrink: 1 },
  lessonMeta: { fontSize: 13, color: '#6b6a8c' },
  detail: { backgroundColor: '#f3ead6', borderRadius: 12, padding: 8, gap: 4 },
  exRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  exNum: { width: 20, fontSize: 13, color: '#6b6a8c' },
  exKind: { flex: 1, fontSize: 14, color: '#22234f' },
  exAr: { fontSize: 24, color: '#22234f', minWidth: 40, textAlign: 'center' },
  exChoices: { fontSize: 18, color: '#6b6a8c', minWidth: 70, textAlign: 'right' },
});
