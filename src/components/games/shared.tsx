import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Level } from '../../core/curriculum';
import type { Step } from '../../core/lesson';
import type { Utterance } from '../../core/voice';
import { fr } from '../../i18n/fr';
import { Icon, type IconName } from '../Icon';
import { colors, radius, space, touch } from '../theme';
import { AppText } from '../Typography';

export type GameOutcome = { missed: string[]; scored?: boolean };

/** What every game receives from the lesson screen. */
export type GameProps = {
  step: Step;
  level: Level;
  onDone: (o: GameOutcome) => void;
  /** Says Arabic letters / sounds (the voice of the app). */
  say: (u: Utterance[]) => void;
  speaking: boolean;
  invite: boolean;
  onSpeaker: () => void;
  haptics: boolean;
  compact: boolean;
};

/** Side of square cells to fit `perRow` cells in the screen width. */
export function useCellSide(perRow: number, max = 150): number {
  const { width } = useWindowDimensions();
  const area = Math.min(width - space.m * 2, 560);
  return Math.floor(Math.max(72, Math.min(max, (area - space.s * (perRow - 1)) / perRow)));
}

/** Rows of cells, right to left (reading order of Arabic). */
export function Grid({ perRow, children }: { perRow: number; children: ReactNode[] }) {
  const rows: ReactNode[][] = [];
  for (let i = 0; i < children.length; i += perRow) rows.push(children.slice(i, i + perRow));
  return (
    <View style={styles.grid}>
      {rows.map((r, i) => (
        <View key={i} style={styles.row}>
          {r}
        </View>
      ))}
    </View>
  );
}

/** A big round answer button with an icon and a word (Oui / Non, Pareil / Différent). */
export function RoundChoice({
  label, icon, tone, onPress, disabled, highlight,
}: { label: string; icon: IconName; tone: 'success' | 'primary' | 'gentle'; onPress: () => void; disabled?: boolean; highlight?: 'correct' | 'notYet' }) {
  const face = highlight === 'correct' ? colors.success : highlight === 'notYet' ? colors.gentle : tone === 'success' ? colors.success : tone === 'gentle' ? colors.gentle : colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.round, { backgroundColor: face, opacity: disabled && !highlight ? 0.5 : 1, transform: [{ scale: pressed ? 0.95 : 1 }] }]}
    >
      <Icon name={icon} size={40} color={colors.onColor} />
      <AppText variant="body" bold color={colors.onColor}>
        {label}
      </AppText>
    </Pressable>
  );
}

/** « 3 / 5 » under a game. */
export function Counter({ text }: { text: string }) {
  return (
    <AppText variant="caption" color={colors.inkSoft} center>
      {text}
    </AppText>
  );
}

export const gameText = fr.games;

const styles = StyleSheet.create({
  grid: { gap: space.s, alignItems: 'center' },
  row: { flexDirection: 'row-reverse', gap: space.s, justifyContent: 'center' },
  round: {
    minWidth: 132, minHeight: touch.big + 40, paddingHorizontal: space.l, paddingVertical: space.m,
    borderRadius: radius.l, alignItems: 'center', justifyContent: 'center', gap: space.xs,
  },
});
