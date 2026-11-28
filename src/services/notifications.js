/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/services/notifications.js
 * Layer: Layer 2 — Services & Native Device APIs (Expo Notifications)
 *
 * MOTO:
 * Configure foreground notification behavior, Android notification channels,
 * and immediate local push alerts whenever a user's spending crosses 85% or
 * 100% of an active budget goal.
 * ============================================================================
 */

import {
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

// === 1. Idempotent Foreground Handler Setup ===
let handlerConfigured = false;

export function configureNotifications() {
  if (handlerConfigured) return;
  handlerConfigured = true;
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// === 2. Permission & Android Channel Negotiation ===
export async function ensureNotificationPermission() {
  try {
    if (Platform.OS === 'android') {
      await setNotificationChannelAsync('goal-alerts', {
        name: 'Goal Threshold Alerts',
        importance: 6, // AndroidImportance.HIGH
      });
    }
    const existing = await getPermissionsAsync();
    if (existing.status === 'granted') return true;
    const requested = await requestPermissionsAsync();
    return requested.status === 'granted';
  } catch {
    return false;
  }
}

// === 3. Local Threshold Dispatch ===
export async function sendThresholdNotification(title, body) {
  try {
    configureNotifications();
    const granted = await ensureNotificationPermission();
    if (!granted) return;
    await scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: null,
    });
  } catch {
    // Notification delivery is best-effort on unsupported environments
  }
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (services/notifications.js)
 * ============================================================================
 * - `Platform.OS`: Branches behavior specifically for `'android'` vs `'ios'` system APIs.
 * - Android Notification Channel (`goal-alerts`): Required on Android 8+ to display high-priority alert banners with sound.
 * - `trigger: null`: Instructs `expo-notifications` to fire the local alert immediately rather than scheduling a future date.
 * - Guard Flag (`handlerConfigured`): Prevents registering duplicate global notification handlers across re-renders.
 * ============================================================================
 */
