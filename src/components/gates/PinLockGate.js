/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/gates/PinLockGate.js
 * Layer: Layer 5 — Security & Launch Gate Components
 *
 * MOTO:
 * Block access to all navigation tabs on app launch (or manual lock) until
 * the user verifies their configured 4-digit numeric App PIN.
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFinance } from '../../hooks/useFinance';
import { BrandMark } from '../ui/BrandLogo';

// === 1. PIN Lock Gate Component ===
// Simple Samajh: Jab App PIN Lock ON hota hai, toh `app/_layout.js` saare tabs chhupa kar yeh screen dikhata hai.
// Sahi 4-digit PIN daalne par `unlockApp(pinInput)` `isLocked` ko false kar deta hai aur main app khul jaata hai.
export function PinLockGate() {
  const { theme, unlockApp } = useFinance();
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const handleSubmit = () => {
    if (!unlockApp(pinInput)) {
      setPinError('Incorrect PIN. Please try again.');
      setPinInput('');
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.pinCenter}
      >
        <View
          style={[
            styles.pinCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <BrandMark size="lg" />
          <Text style={styles.pinTitle}>
            <Text style={{ color: theme.text }}>My</Text>
            <Text style={{ color: theme.isDark ? '#34D399' : '#059669' }}>Money</Text>
            <Text style={{ color: theme.text }}> Locked</Text>
          </Text>
          <Text style={[styles.pinSub, { color: theme.textMuted }]}>
            Enter your 4-digit PIN to continue.
          </Text>
          <TextInput
            value={pinInput}
            onChangeText={(t) => {
              setPinInput(t.replace(/\D/g, '').slice(0, 4));
              setPinError('');
            }}
            keyboardType="number-pad"
            maxLength={4}
            secureTextEntry
            placeholder="••••"
            placeholderTextColor={theme.textMuted}
            onSubmitEditing={handleSubmit}
            style={[
              styles.pinInput,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.borderStrong,
                color: theme.text,
              },
            ]}
          />
          {pinError ? <Text style={styles.errorText}>{pinError}</Text> : null}
          <Pressable
            onPress={handleSubmit}
            style={[styles.primaryBtn, { backgroundColor: theme.primaryBtnBg }]}
          >
            <Text style={[styles.primaryBtnText, { color: theme.primaryBtnText }]}>Unlock</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// === 2. Component Styles ===
const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  pinCenter: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  pinCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  pinTitle: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 4,
  },
  pinSub: {
    fontSize: 13,
  },
  pinInput: {
    width: '100%',
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 12,
    marginTop: 6,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  primaryBtn: {
    width: '100%',
    minHeight: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/gates/PinLockGate.js)
 * ============================================================================
 * - Gate Pattern: Rendered conditionally at root (`app/_layout.js`) so protected routes never mount until `isLocked` is cleared.
 * - Input Sanitization (`t.replace(/\D/g, '').slice(0, 4)`): Restricts text input strictly to 4 digits.
 * - `keyboardType="number-pad"` & `secureTextEntry`: Opens the OS numeric keypad and masks digits while typing.
 * ============================================================================
 */
