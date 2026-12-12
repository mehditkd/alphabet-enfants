import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Light vibrations only: a gentle tap, never a "buzz" for mistakes.

function safe(run: () => Promise<void>) {
  if (Platform.OS === 'web') return;
  run().catch(() => {
    // Haptics unavailable (simulator, setting off): silently ignore.
  });
}

/** A light tap when a button or card is pressed. */
export function tapHaptic() {
  safe(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** A short happy pattern for a right answer. */
export function successHaptic() {
  safe(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** Same light tap as a press for "not yet": no warning vibration for children. */
export function gentleHaptic() {
  safe(() => Haptics.selectionAsync());
}
