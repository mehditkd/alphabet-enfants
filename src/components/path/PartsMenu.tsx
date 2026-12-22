// A66 (Mehdi, 22/12): « un menu pour choisir ce qu'on a envie de faire, sans défiler tout en bas »
// — the parts of the programme as big cards, plus « Mon alphabet » and « Ma maison ». Touching
// an open part closes the menu and brings the path to its lesson to play. A locked part says why.

import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLetter } from '../../core/letters';
import type { MenuPart } from '../../core/menu';
import type { NodeGlyph } from '../../core/path';
import { syllableText } from '../../core/syllables';
import { fr } from '../../i18n/fr';
import { gentleHaptic, tapHaptic } from '../haptics';
import { Icon } from '../Icon';
import { Sink } from '../Sink';
import { colors, radius, space, touch } from '../theme';
import { AppText, ArabicText } from '../Typography';

const m = fr.menu;

type Props = {
  parts: readonly MenuPart[];
  /** A glyph to show on each part (its first lesson's), by section id. */
  glyphs: ReadonlyMap<number, NodeGlyph>;
  onPart: (p: MenuPart) => void;
  onAlphabet: () => void;
  onHouse: () => void;
  onClose: () => void;
  /** The part whose « locked » message is shown. */
  lockedSaid: number | null;
  onLocked: (sectionId: number) => void;
};

function glyphText(g: NodeGlyph | undefined): string | undefined {
  if (!g) return undefined;
  if (g.kind === 'letter') return getLetter(g.letterId).char;
  if (g.kind === 'syllable') return syllableText(g.syllableId);
  return undefined;
}

export function PartsMenu({ parts, glyphs, onPart, onAlphabet, onHouse, onClose, lockedSaid, onLocked }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[StyleSheet.absoluteFill, styles.root, { paddingTop: insets.top }]} accessibilityViewIsModal>
      <View style={styles.top}>
        <AppText variant="title" accessibilityRole="header" style={styles.title}>
          {m.title}
        </AppText>
        <Sink accessibilityLabel={m.close} onPress={onClose} edgeColor={colors.borderStrong} height={touch.min} borderRadius={radius.round} style={{ width: touch.min }} faceStyle={styles.closeFace}>
          <Icon name="cross" size={26} color={colors.primary} />
        </Sink>
      </View>
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.shortcuts}>
          <Sink accessibilityLabel={fr.alphabet.button} onPress={onAlphabet} edgeColor={colors.goldDark} height={64} borderRadius={radius.m} style={styles.shortcut} faceStyle={[styles.shortcutFace, styles.gold]}>
            <ArabicText size={26} color={colors.goldInk}>{getLetter('alif').char}</ArabicText>
            <AppText variant="body" bold color={colors.goldInk}>{fr.alphabet.button}</AppText>
          </Sink>
          <Sink accessibilityLabel={fr.house.button} onPress={onHouse} edgeColor={colors.goldDark} height={64} borderRadius={radius.m} style={styles.shortcut} faceStyle={[styles.shortcutFace, styles.gold]}>
            <Icon name="house" size={28} color={colors.goldInk} />
            <AppText variant="body" bold color={colors.goldInk}>{fr.house.button}</AppText>
          </Sink>
        </View>
        {parts.map((part) => {
          const sec = fr.curriculum.sections[part.sectionId];
          const open = part.status === 'open' || part.status === 'done';
          const g = glyphText(glyphs.get(part.sectionId));
          const label = `${m.part(part.sectionId)} : ${sec.title}. ${part.status === 'soon' ? m.soon : part.status === 'locked' ? m.locked : m.progress(part.done, part.total)}`;
          return (
            <View key={part.sectionId}>
              <Sink
                accessibilityLabel={label}
                onPress={() => {
                  if (open) {
                    tapHaptic();
                    onPart(part);
                  } else {
                    gentleHaptic();
                    onLocked(part.sectionId);
                  }
                }}
                edgeColor={open ? colors.primaryDark : colors.border}
                height={96}
                borderRadius={radius.l}
                faceStyle={[styles.card, open ? styles.cardOpen : styles.cardLocked]}
              >
                <View style={[styles.badge, open ? styles.badgeOpen : styles.badgeLocked]}>
                  {g ? <ArabicText size={34} color={open ? colors.primary : colors.inkSoft}>{g}</ArabicText> : <AppText variant="title" bold color={open ? colors.primary : colors.inkSoft}>{part.sectionId}</AppText>}
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="caption" bold color={open ? colors.onColor : colors.inkSoft}>{m.part(part.sectionId)}</AppText>
                  <AppText variant="body" bold color={open ? colors.onColor : colors.ink} numberOfLines={2}>{sec.title}</AppText>
                  <AppText variant="caption" color={open ? colors.onColor : colors.inkSoft}>
                    {part.status === 'soon' ? m.soon : part.status === 'locked' ? m.locked : m.progress(part.done, part.total)}
                  </AppText>
                </View>
                {part.status === 'done' ? <Icon name="check" size={28} color={colors.onColor} /> : !open ? <Icon name="lock" size={26} color={colors.inkSoft} /> : <View style={styles.forward}><Icon name="arrow" size={26} color={colors.onColor} /></View>}
              </Sink>
              {lockedSaid === part.sectionId && (
                <AppText variant="caption" center color={colors.inkSoft} style={styles.lockedSay}>{m.lockedWhy}</AppText>
              )}
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { backgroundColor: colors.background },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m, paddingVertical: space.xs, width: '100%', maxWidth: 640, alignSelf: 'center' },
  title: { flex: 1 },
  closeFace: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: radius.round, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.surface },
  content: { paddingHorizontal: space.m, gap: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
  shortcuts: { flexDirection: 'row', gap: space.m },
  shortcut: { flex: 1 },
  shortcutFace: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.s, borderRadius: radius.m, borderWidth: 2 },
  gold: { backgroundColor: colors.gold, borderColor: colors.goldDark },
  card: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.m, paddingHorizontal: space.m, borderRadius: radius.l, borderWidth: 2 },
  cardOpen: { backgroundColor: colors.primary, borderColor: colors.primaryDark },
  cardLocked: { backgroundColor: colors.surfaceSunk, borderColor: colors.border },
  badge: { width: 64, height: 64, borderRadius: radius.m, alignItems: 'center', justifyContent: 'center' },
  badgeOpen: { backgroundColor: colors.surface },
  badgeLocked: { backgroundColor: colors.surface, opacity: 0.7 },
  lockedSay: { marginTop: space.xs },
  forward: { transform: [{ rotate: '180deg' }] },
});
