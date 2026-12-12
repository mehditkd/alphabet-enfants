import { useEffect, useReducer, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GATE_MAX_DIGITS, gateReducer, initialGate, isWaiting, waitSeconds, type GateAction, type GateState } from '../../core/parentGate';
import { fr } from '../../i18n/fr';
import { BigButton } from '../BigButton';
import { tapHaptic } from '../haptics';
import { colors, radius, space, type } from '../theme';
import { AppText } from '../Typography';

const g = fr.parents.gate;
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

type Props = { onOpen: () => void; onBack: () => void };

/**
 * Parental gate (A30): a multiplication written in words, answered on a keypad. Wrong answers
 * get a new question; three in a row and the keypad rests 30 s. Never spoken out loud.
 */
export function ParentGate({ onOpen, onBack }: Props) {
  const [state, dispatch] = useReducer(
    (s: GateState, a: GateAction) => gateReducer(s, a, Date.now()),
    undefined,
    () => initialGate(),
  );
  const [now, setNow] = useState(() => Date.now());
  const waiting = isWaiting(state, now);

  useEffect(() => {
    if (state.open) onOpen();
  }, [state.open, onOpen]);

  // Countdown while waiting.
  useEffect(() => {
    if (state.waitUntil <= Date.now()) return;
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [state.waitUntil]);

  const press = (a: GateAction) => {
    tapHaptic();
    dispatch(a);
  };
  const full = state.input.length >= GATE_MAX_DIGITS;

  return (
    <View style={styles.root}>
      <View style={styles.head}>
        <AppText variant="title" center accessibilityRole="header">
          {g.title}
        </AppText>
        <AppText variant="body" center color={colors.inkSoft}>
          {g.lead}
        </AppText>
        <AppText variant="title" center color={colors.primary} style={styles.question}>
          {state.challenge.text}
        </AppText>
      </View>

      <View
        style={[styles.display, state.lastWrong && styles.displayWrong]}
        accessible
        accessibilityLabel={`${g.answer} : ${state.input || g.empty}`}
        accessibilityLiveRegion="polite"
      >
        <AppText variant="display" center>
          {state.input || ' '}
        </AppText>
      </View>
      <AppText variant="caption" center color={colors.gentleDark} accessibilityLiveRegion="polite" style={styles.message}>
        {waiting ? g.wait(waitSeconds(state, now)) : state.lastWrong ? g.wrong : ' '}
      </AppText>

      <View style={styles.pad}>
        {KEYS.map((d) => (
          <Key key={d} label={String(d)} a11y={g.digit(d)} disabled={waiting || full} onPress={() => press({ type: 'digit', digit: d })} />
        ))}
        <Key label="⌫" a11y={g.erase} disabled={waiting || state.input === ''} onPress={() => press({ type: 'erase' })} />
        <Key label="0" a11y={g.digit(0)} disabled={waiting || full || state.input === ''} onPress={() => press({ type: 'digit', digit: 0 })} />
        <Key ok label="✓" a11y={g.ok} disabled={waiting || state.input === ''} onPress={() => dispatch({ type: 'submit' })} />
      </View>

      <BigButton label={g.back} variant="secondary" onPress={onBack} />
    </View>
  );
}

function Key({ label, a11y, disabled, ok, onPress }: { label: string; a11y: string; disabled?: boolean; ok?: boolean; onPress: () => void }) {
  return (
    <View style={styles.keySlot}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [styles.key, ok && styles.keyOk, disabled && styles.keyDisabled, pressed && styles.keyPressed]}
      >
        <AppText variant="title" center color={disabled ? colors.disabledInk : ok ? colors.onColor : colors.ink}>
          {label}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: space.m },
  head: { gap: space.s, marginTop: space.m },
  question: { marginTop: space.s },
  display: {
    alignSelf: 'center',
    minWidth: 140,
    height: 72,
    justifyContent: 'center',
    borderRadius: radius.m,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    paddingHorizontal: space.l,
  },
  displayWrong: { borderColor: colors.gentle, backgroundColor: colors.gentleSoft },
  message: { minHeight: Math.round(type.caption * 1.3) * 2 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: space.s },
  keySlot: { width: '31.5%' },
  key: {
    height: 64,
    justifyContent: 'center',
    borderRadius: radius.m,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  keyOk: { backgroundColor: colors.success, borderColor: colors.successDark },
  keyDisabled: { backgroundColor: colors.surfaceSunk, borderColor: colors.surfaceSunk },
  keyPressed: { borderBottomWidth: 2, marginTop: 3 },
});
