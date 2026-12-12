import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, space } from './theme';

type Props = { children: ReactNode; scroll?: boolean; style?: StyleProp<ViewStyle> };

/** Page background (warm sand) with safe-area padding. */
export function Screen({ children, scroll, style }: Props) {
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: insets.top + space.m,
    paddingBottom: insets.bottom + space.m,
    paddingLeft: insets.left + space.m,
    paddingRight: insets.right + space.m,
  };
  if (scroll) {
    return (
      <ScrollView style={styles.root} contentContainerStyle={[padding, styles.content, style]}>
        {children}
      </ScrollView>
    );
  }
  return <View style={[styles.root, padding, styles.content, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { gap: space.m, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
