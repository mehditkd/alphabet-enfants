// Daily parent reminder (A30) with expo-notifications: a LOCAL notification only (no push, no
// server, nothing sent online). Loaded lazily so the child's screens never load the module.

import { Platform } from 'react-native';
import { parseTime, reminderContent } from '../core/reminder';
import { fr } from '../i18n/fr';

export type ReminderStatus = 'scheduled' | 'off' | 'denied' | 'unsupported';

const CHANNEL = 'parent-reminder';

/**
 * Cancels the previous reminder and, if `enabled`, schedules one every day at `time`.
 * Asks the permission only when `ask` is true (the parent just turned the reminder on).
 * Never throws: returns what happened so the screen can explain it.
 */
export async function syncReminder(enabled: boolean, time: string, childNames: readonly string[], ask: boolean): Promise<ReminderStatus> {
  if (Platform.OS === 'web') return enabled ? 'unsupported' : 'off';
  try {
    const N = await import('expo-notifications');
    await N.cancelAllScheduledNotificationsAsync();
    if (!enabled) return 'off';
    if (Platform.OS === 'android') {
      // Android 13+: a channel must exist before asking the permission.
      await N.setNotificationChannelAsync(CHANNEL, { name: fr.parents.reminder.channel, importance: N.AndroidImportance.DEFAULT });
    }
    let perm = await N.getPermissionsAsync();
    if (!perm.granted && ask && perm.canAskAgain) {
      perm = await N.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: false, allowBadge: false } });
    }
    if (!perm.granted) return 'denied';
    const { hour, minute } = parseTime(time);
    const { title, body } = reminderContent(childNames);
    await N.scheduleNotificationAsync({
      content: { title, body, sound: false },
      trigger: { type: N.SchedulableTriggerInputTypes.DAILY, hour, minute, channelId: CHANNEL },
    });
    return 'scheduled';
  } catch (e) {
    console.warn('reminder: scheduling failed', e);
    return 'unsupported';
  }
}
