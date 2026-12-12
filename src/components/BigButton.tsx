import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { tapHaptic } from './haptics';
import { colors, fonts, radius, space, touch, type } from './theme';

export type ButtonVariant = 'primary' | 'success' | 'gold' | 'secondary';

const PALETTE: Record<ButtonVariant, { face: string; edge: string; text: string; border?: string }> = {
  primary: { face: colors.primary, edge: colors.primaryDark, text: colors.onColor },
  success: { face: colors.success, edge: colors.successDark, text: colors.onColor },
  gold: { face: colors.gold, edge: colors.goldDark, text: colors.goldInk },
  secondary: { face: colors.surface, edge: colors.borderStrong, text: colors.primary, border: colors.border },
};

type Props = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  /** Optional icon shown before the label. */
  icon?: ReactNode;
  /** Full width (default) or hugging its content. */
  block?: boolean;
  /** "big" for Petits (80 dp), "normal" otherwise (64 dp). */
  size?: 'normal' | 'big';
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/**
 * The main action button ("Vérifier", "Continuer"): big, chunky, with a 3D edge
 * that sinks when pressed so a child feels the press even without sound.
 */
export function BigButton({
  label, onPress, variant = 'primary', disabled, icon, block = true, size = 'normal', style, accessibilityHint,
}: Props) {
  const p = PALETTE[variant];
  const height = size === 'big' ? touch.big : touch.min;
  const face = disabled ? colors.disabled : p.face;
  const edge = disabled ? colors.disabled : p.edge;
  const text = disabled ? colors.disabledInk : p.text;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPressIn={() => !disabled && tapHaptic()}
      onPress={onPress}
      hitSlop={8}
      style={[block ? styles.block : styles.hug, { height: height + touch.edge }, style]}
    >
      {({ pressed }) => {
        const sunk = pressed && !disabled;
        return (
          // The edge sits `touch.edge` lower than the face; pressing slides the face down onto it.
          <View style={[styles.edge, { backgroundColor: edge, height }]}>
            <View
              style={[
                styles.face,
                {
                  backgroundColor: face,
                  height,
                  top: -touch.edge,
                  borderColor: disabled ? colors.disabled : (p.border ?? face),
                },
                sunk && { top: 0 },
              ]}
            >
              {icon}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[styles.label, { color: text, fontSize: size === 'big' ? type.button + 4 : type.button }]}
              >
                {label}
              </Text>
            </View>
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: 'stretch' },
  hug: { alignSelf: 'center', minWidth: 160 },
  edge: { borderRadius: radius.m, top: touch.edge },
  face: {
    borderRadius: radius.m,
    borderWidth: 2,
    paddingHorizontal: space.l,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.s,
  },
  label: { fontFamily: fonts.latinBold, letterSpacing: 0.3 },
});
