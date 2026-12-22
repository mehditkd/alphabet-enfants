import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, ArabicText, colors, Icon, Nour, radius, space, tapHaptic, touch } from '../components';
import { Sink } from '../components/Sink';
import { alphabetCells, alphabetCount, type AlphabetCell } from '../core/alphabet';
import { allLessons } from '../core/curriculum';
import { ensureActiveProfile, lessonStars, loadLearner, type Profile } from '../core/db/repo';
import { getLetter } from '../core/letters';
import { houseLetters } from '../core/treasures';
import { fr } from '../i18n/fr';
import { useDb } from '../storage/database';
import { letterName, voice } from '../voice';

// A64 — « Mon alphabet » (Mehdi, 22/12): the 28 letters, lit one by one as the child learns them.
// A learned letter says its name when touched; a letter not learned yet stays dark and quiet
// (the child meets it in its lesson first). Gold star: recognized and heard well (core/alphabet.ts).

const a = fr.alphabet;

function useAlphabet() {
  const db = useDb();
  const [data, setData] = useState<{ profile: Profile; cells: AlphabetCell[] } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      (async () => {
        const profile = await ensureActiveProfile(db, fr.path.defaultChildName, Date.now());
        const [stars, learner] = await Promise.all([lessonStars(db, profile.id), loadLearner(db, profile.id)]);
        const taught = houseLetters(allLessons(), new Set(stars.keys()));
        if (alive) setData({ profile, cells: alphabetCells(taught, learner) });
      })().catch((e) => console.warn('alphabet: load failed', e));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return data;
}

export default function AlphabetScreen() {
  const data = useAlphabet();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [touched, setTouched] = useState<string | null>(null);
  if (!data) return <View style={styles.root} />;
  const count = alphabetCount(data.cells);
  const perRow = width < 380 ? 4 : 5;
  const side = Math.floor((Math.min(width, 560) - space.m * 2 - space.s * (perRow - 1)) / perRow);
  const rows: AlphabetCell[][] = [];
  for (let i = 0; i < data.cells.length; i += perRow) rows.push(data.cells.slice(i, i + perRow));

  const touch1 = (c: AlphabetCell) => {
    if (c.glow === 'off') return;
    tapHaptic();
    setTouched(c.id);
    voice.say([letterName(c.id)]);
  };
  const back = () => {
    voice.stop();
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.top}>
        <Sink accessibilityLabel={a.back} onPress={back} edgeColor={colors.borderStrong} height={touch.min} borderRadius={radius.round} style={{ width: touch.min }} faceStyle={styles.backFace}>
          <Icon name="arrow" size={30} color={colors.primary} />
        </Sink>
        <AppText variant="title" accessibilityRole="header" style={styles.title} numberOfLines={1}>
          {a.title}
        </AppText>
        <View style={{ width: touch.min }} />
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.head}>
          <Nour size={90} mood="idle" level={Math.min(4, Math.floor(count.lit / 7)) as 0 | 1 | 2 | 3 | 4} color={data.profile.lanternColor} />
          <View style={{ flex: 1 }}>
            <AppText variant="title" bold>{a.count(count.lit, count.total)}</AppText>
            <AppText variant="body" color={colors.inkSoft}>{count.lit === 0 ? a.empty : count.lit === count.total ? a.all : a.hint}</AppText>
          </View>
        </View>
        <View style={styles.grid}>
          {rows.map((r, i) => (
            <View key={i} style={styles.row}>
              {r.map((c) => (
                <Sink
                  key={c.id}
                  accessibilityLabel={c.glow === 'off' ? a.locked : getLetter(c.id).nameFr}
                  onPress={() => touch1(c)}
                  edgeColor={c.glow === 'off' ? colors.border : colors.goldDark}
                  height={side}
                  borderRadius={radius.m}
                  style={{ width: side }}
                  faceStyle={[styles.cell, c.glow === 'off' ? styles.cellOff : styles.cellLit, touched === c.id && styles.cellTouched]}
                >
                  <ArabicText size={Math.round(side * 0.5)} color={c.glow === 'off' ? colors.border : colors.ink}>
                    {getLetter(c.id).char}
                  </ArabicText>
                  {c.glow === 'star' && (
                    <View style={styles.star}>
                      <Icon name="star" size={18} color={colors.goldDark} />
                    </View>
                  )}
                </Sink>
              ))}
            </View>
          ))}
        </View>
        <AppText variant="caption" center color={colors.inkSoft}>{a.legend}</AppText>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m, paddingVertical: space.xs, width: '100%', maxWidth: 640, alignSelf: 'center' },
  backFace: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  title: { flex: 1, textAlign: 'center' },
  content: { paddingHorizontal: space.m, gap: space.l, alignItems: 'center', width: '100%', maxWidth: 640, alignSelf: 'center' },
  head: { flexDirection: 'row', alignItems: 'center', gap: space.m, alignSelf: 'stretch' },
  grid: { gap: space.s },
  row: { flexDirection: 'row-reverse', gap: space.s },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.m, borderWidth: 2 },
  cellOff: { backgroundColor: colors.surfaceSunk, borderColor: colors.border },
  cellLit: { backgroundColor: colors.goldSoft, borderColor: colors.gold },
  cellTouched: { borderColor: colors.goldDark, borderWidth: 3 },
  star: { position: 'absolute', top: 3, right: 3 },
});
