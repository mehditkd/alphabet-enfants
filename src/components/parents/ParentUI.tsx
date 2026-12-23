// Building blocks of the parent area (A30). Adult screens: calmer, denser than the child's
// screens, but with the same charter (sand, indigo, 3D edges, Andika) and 48 dp+ targets.

import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { tapHaptic } from '../haptics';
import { colors, radius, space } from '../theme';
import { AppText } from '../Typography';

export function Card({ title, lead, children }: { title?: string; lead?: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      {title ? (
        <AppText variant="body" bold accessibilityRole="header">
          {title}
        </AppText>
      ) : null}
      {lead ? (
        <AppText variant="caption" color={colors.inkSoft}>
          {lead}
        </AppText>
      ) : null}
      {children}
    </View>
  );
}

/** A labelled on/off switch, the whole row is touchable. */
export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value }}
      onPress={() => {
        tapHaptic();
        onChange(!value);
      }}
      style={styles.toggleRow}
    >
      <View style={styles.toggleText}>
        <AppText variant="body">{label}</AppText>
        {hint ? (
          <AppText variant="caption" color={colors.inkSoft}>
            {hint}
          </AppText>
        ) : null}
      </View>
      {/* The row is the switch for screen readers; the drawn one is hidden (also on the web, A53). */}
      <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: colors.borderStrong, true: colors.success }}
          thumbColor={colors.surface}
          accessibilityElementsHidden
          importantForAccessibility="no"
        />
      </View>
    </Pressable>
  );
}

export type Choice<T extends string | number> = { value: T; label: string; sub?: string };

/** Big segmented choice (level, goal, voice speed). */
export function ChoiceRow<T extends string | number>({
  choices,
  value,
  onChange,
  label,
  stacked,
}: {
  choices: readonly Choice<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  /** One choice per line (long descriptions). */
  stacked?: boolean;
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.choices, stacked && styles.choicesStacked]}>
      {choices.map((c) => {
        const on = c.value === value;
        return (
          <Pressable
            key={String(c.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={c.sub ? `${c.label}, ${c.sub}` : c.label}
            onPress={() => {
              tapHaptic();
              onChange(c.value);
            }}
            style={({ pressed }) => [
              styles.choice,
              !stacked && styles.choiceFlex,
              on && styles.choiceOn,
              pressed && styles.choicePressed,
            ]}
          >
            <AppText variant="body" bold center={!stacked} color={on ? colors.primary : colors.ink}>
              {c.label}
            </AppText>
            {c.sub ? (
              <AppText variant="caption" center={!stacked} color={colors.inkSoft}>
                {c.sub}
              </AppText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.m,
    borderWidth: 2,
    borderColor: colors.border,
    borderBottomWidth: 5,
    padding: space.m,
    gap: space.m,
  },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: space.m, minHeight: 56 },
  toggleText: { flex: 1, gap: 2 },
  choices: { flexDirection: 'row', gap: space.s },
  choicesStacked: { flexDirection: 'column' },
  choice: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: space.m,
    paddingVertical: space.s,
    borderRadius: radius.s,
    borderWidth: 2,
    borderBottomWidth: 4,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  choiceFlex: { flex: 1, paddingHorizontal: space.xs },
  choiceOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  choicePressed: { borderBottomWidth: 2, marginTop: 2 },
});
