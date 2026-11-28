/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/_layout.js
 * Layer: Layer 7 — Expo Router Root Shell & Security Gatekeeper
 *
 * MOTO:
 * Wrap the entire native app with GestureHandlerRootView, SafeAreaProvider,
 * and FinanceProvider, hold back navigation until SQLite hydration finishes,
 * enforce optional PIN lock before mounting the tab stack directly, and
 * host global modals (AddExpenseModal, GoalModal, ToastHost) at the root.
 * ============================================================================
 */

import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FinanceProvider } from '../context/FinanceContext';
import { useFinance } from '../hooks/useFinance';
import { AddExpenseModal } from '../components/modals/AddExpenseModal';
import { GoalModal } from '../components/modals/GoalModal';
import { ToastHost } from '../components/ui/Modal';
import { PinLockGate } from '../components/gates/PinLockGate';

// === 1. Hydrated Navigation & Security Gate Controller ===
function RootNavigator() {
  const { hydrated, theme, isLocked } = useFinance();

  if (!hydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: theme.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator size="large" color="#10B981" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style={theme.isDark ? 'light' : 'dark'} />
      {isLocked ? (
        <PinLockGate />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        </Stack>
      )}
      <AddExpenseModal />
      <GoalModal />
      <ToastHost />
    </>
  );
}

// === 2. Application Provider Tree ===
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <FinanceProvider>
          <RootNavigator />
        </FinanceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/_layout.js)
 * ============================================================================
 * - Expo Router Root Layout (`src/app/_layout.js`): Special file-based routing entry that wraps every screen in the app.
 * - `GestureHandlerRootView`: Required native root container enabling fluid touch gestures and bottom sheets across Android/iOS.
 * - `SafeAreaProvider`: Measures device notch, status bar, and home-indicator insets for safe edge spacing.
 * - Hydration Guard (`!hydrated`): Prevents flicker or premature redirects while SQLite & AsyncStorage load initial state.
 * - Direct Launch & Optional PIN (`isLocked` -> `<Stack>`): Opens straight onto Home tabs unless the user enabled App PIN Lock.
 * - Global Overlay Mounting: Keeps `<AddExpenseModal />`, `<GoalModal />`, and `<ToastHost />` accessible from any screen.
 * ============================================================================
 */
