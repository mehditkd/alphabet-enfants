import { Children, type ReactNode } from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';
import { frenchSpacing } from '../core/frenchSpacing';
import { arabicLineHeight, colors, fonts, type } from './theme';

type Variant = 'caption' | 'body' | 'title' | 'display';

type AppTextProps = TextProps & { variant?: Variant; bold?: boolean; color?: string; center?: boolean };

/** Latin (French) text in Andika, the font made for beginning readers. */
/** French text: keeps "?", "!", ":" and "»" on the line of their word (A53). */
function spaced(children: ReactNode): ReactNode {
  if (typeof children === 'string') return frenchSpacing(children);
  if (Array.isArray(children)) return Children.map(children, (c) => (typeof c === 'string' ? frenchSpacing(c) : c));
  return children;
}

export function AppText({ variant = 'body', bold, color = colors.ink, center, style, children, ...rest }: AppTextProps) {
  const isHeading = variant === 'title' || variant === 'display';
  return (
    <Text
      {...rest}
      children={spaced(children)}
      style={[
        {
          fontFamily: bold || isHeading ? fonts.latinBold : fonts.latin,
          fontSize: type[variant],
          lineHeight: Math.round(type[variant] * 1.3),
          color,
          textAlign: center ? 'center' : undefined,
        },
        style,
      ]}
    />
  );
}

type ArabicTextProps = TextProps & { size?: number; bold?: boolean; color?: string };

/**
 * Arabic letters and words for learning, in Noto Naskh Arabic.
 * Never use it to write Quran text by hand: Quran text comes from getVerse() only.
 */
export function ArabicText({ size = type.arabic, bold, color = colors.ink, style, ...rest }: ArabicTextProps) {
  return (
    <Text
      {...rest}
      style={[
        styles.arabic,
        { fontFamily: bold ? fonts.arabicBold : fonts.arabic, fontSize: size, lineHeight: arabicLineHeight(size), color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  arabic: { writingDirection: 'rtl', textAlign: 'center', includeFontPadding: false },
});

type QuranTextProps = TextProps & { size?: number; color?: string };

/**
 * Quran text in the official KFGQPC Uthmanic Hafs font (A40b). `children` must come from
 * src/core/quran.ts (getVerse) or src/core/openings.ts (openingText): never typed by hand.
 */
export function QuranText({ size = type.arabic, color = colors.ink, style, ...rest }: QuranTextProps) {
  return (
    <Text
      {...rest}
      style={[styles.arabic, { fontFamily: fonts.quran, fontSize: size, lineHeight: Math.round(size * 1.7), color }, style]}
    />
  );
}
