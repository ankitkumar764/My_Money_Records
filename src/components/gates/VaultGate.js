/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/gates/VaultGate.js
 * Layer: Layer 5 — Security & Vault Gate Components
 *
 * MOTO:
 * Protect private Account and Savings ledgers behind a shared password and
 * optional Fingerprint / Face ID prompt—handling both first-time Vault setup
 * and subsequent unlocks seamlessly.
 * ============================================================================
 */

import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Eye, EyeOff, Fingerprint, Lock, ShieldCheck } from 'lucide-react-native';
import { useFinance } from '../../hooks/useFinance';
import { isBiometricSupported } from '../../services/vaultAuth';

// === 1. Shared Vault Security Gate ===
// Simple Samajh: Account aur Savings screen kholne se pehle yeh gate check karta hai ki Vault password pehle se set hai ya nahi (`hasPassword`).
// Agar set nahi hai toh "Create Password" screen dikhata hai, warna "Password / Fingerprint Unlock" screen dikhata hai.
export function VaultGate({
  mode, // 'account' | 'savings'
  onSetup,
  onUnlockPassword,
  onUnlockFingerprint,
}) {
  const { db, theme, pushToast } = useFinance();
  const hasPassword = Boolean(db.settings.savingsPasswordHash);

  const [biometricAvailable, setBiometricAvailable] = useState(false);

  // Setup fields
  const [setupPass, setSetupPass] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [setupShowPass, setSetupShowPass] = useState(false);
  const [wantFingerprint, setWantFingerprint] = useState(true);
  const [setupError, setSetupError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Unlock fields
  const [passwordInput, setPasswordInput] = useState('');
  const [showUnlockPass, setShowUnlockPass] = useState(false);
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    isBiometricSupported().then(setBiometricAvailable);
  }, []);

  // === 2. Contextual Copy for Account vs Savings ===
  const titleSetup = mode === 'account' ? 'Protect Your Account' : 'Lock Your Savings';
  const descSetup =
    mode === 'account'
      ? 'Create a password and optionally enable fingerprint authentication to open Account & Savings.'
      : 'Create a password and optionally enable fingerprint authentication to open Savings.';

  const titleLocked = mode === 'account' ? 'Account Protected' : 'Savings Protected';
  const descLocked =
    mode === 'account'
      ? 'Verify with your password or fingerprint to view your total balance.'
      : 'Verify with your password or fingerprint to open your savings.';

  // === 3. Submission & Verification Handlers ===
  const handleSetupSubmit = async () => {
    setSetupError('');
    if (setupPass.trim().length < 4) {
      setSetupError('Password must be at least 4 characters.');
      return;
    }
    if (setupPass !== setupConfirm) {
      setSetupError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await onSetup(setupPass, wantFingerprint && biometricAvailable);
    setSubmitting(false);

    if (!res.ok) {
      setSetupError(res.error ?? 'Could not configure vault lock.');
      return;
    }
    if (res.warning) {
      pushToast(res.warning, 'warning');
    }
    setSetupPass('');
    setSetupConfirm('');
  };

  const handlePasswordUnlock = async () => {
    setUnlockError('');
    if (!passwordInput.trim()) {
      setUnlockError('Enter your password.');
      return;
    }
    setSubmitting(true);
    const ok = await onUnlockPassword(passwordInput);
    setSubmitting(false);
    if (!ok) {
      setUnlockError('Incorrect password. Please try again.');
      setPasswordInput('');
    }
  };

  const handleFingerprintUnlock = async () => {
    setUnlockError('');
    setSubmitting(true);
    const res = await onUnlockFingerprint();
    setSubmitting(false);
    if (!res.ok) {
      setUnlockError(res.error ?? 'Fingerprint verification failed.');
    }
  };

  // === 4. Render Setup vs Unlock Card ===
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={{ flex: 1, backgroundColor: theme.bg }}
    >
      <ScrollView
        contentContainerStyle={styles.centerContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.headerBlock}>
            <View style={[styles.iconBox, { backgroundColor: theme.primaryBtnBg }]}>
              {hasPassword ? (
                <Lock size={24} color={theme.primaryBtnText} />
              ) : (
                <ShieldCheck size={24} color={theme.primaryBtnText} />
              )}
            </View>
            <Text style={[styles.title, { color: theme.text }]}>
              {hasPassword ? titleLocked : titleSetup}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textMuted }]}>
              {hasPassword ? descLocked : descSetup}
            </Text>
          </View>

          {!hasPassword ? (
            <View style={styles.form}>
              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Vault Password (min 4 characters)
                </Text>
                <View
                  style={[
                    styles.inputRow,
                    { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
                  ]}
                >
                  <TextInput
                    value={setupPass}
                    onChangeText={(t) => {
                      setSetupPass(t);
                      setSetupError('');
                    }}
                    placeholder="Enter password"
                    placeholderTextColor={theme.textMuted}
                    secureTextEntry={!setupShowPass}
                    style={[styles.inputFlex, { color: theme.text }]}
                  />
                  <Pressable onPress={() => setSetupShowPass((v) => !v)} hitSlop={8}>
                    {setupShowPass ? (
                      <EyeOff size={18} color={theme.textMuted} />
                    ) : (
                      <Eye size={18} color={theme.textMuted} />
                    )}
                  </Pressable>
                </View>
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>Confirm Password</Text>
                <TextInput
                  value={setupConfirm}
                  onChangeText={(t) => {
                    setSetupConfirm(t);
                    setSetupError('');
                  }}
                  placeholder="Re-enter password"
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry={!setupShowPass}
                  style={[
                    styles.singleInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.borderStrong,
                      color: theme.text,
                    },
                  ]}
                />
              </View>

              <View
                style={[
                  styles.bioToggleBox,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.borderStrong,
                    opacity: biometricAvailable ? 1 : 0.65,
                  },
                ]}
              >
                <View style={styles.bioToggleLeft}>
                  <Fingerprint size={20} color={theme.text} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.bioTitle, { color: theme.text }]}>
                      Enable Fingerprint Unlock
                    </Text>
                    <Text style={[styles.bioSub, { color: theme.textMuted }]}>
                      {biometricAvailable
                        ? 'Use Fingerprint / Face ID on this device'
                        : 'No biometrics enrolled on this device'}
                    </Text>
                  </View>
                </View>
                <Switch
                  value={wantFingerprint && biometricAvailable}
                  disabled={!biometricAvailable}
                  onValueChange={setWantFingerprint}
                  trackColor={{ false: theme.borderStrong, true: '#16A34A' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {setupError ? <Text style={styles.errorText}>{setupError}</Text> : null}

              <Pressable
                onPress={handleSetupSubmit}
                disabled={submitting}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: theme.primaryBtnBg, opacity: submitting ? 0.6 : 1 },
                ]}
              >
                <Text style={[styles.primaryBtnText, { color: theme.primaryBtnText }]}>
                  {submitting
                    ? 'Setting up...'
                    : `Save Lock & Open ${mode === 'account' ? 'Account' : 'Savings'}`}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.form}>
              <View
                style={[
                  styles.inputRow,
                  { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
                ]}
              >
                <TextInput
                  value={passwordInput}
                  onChangeText={(t) => {
                    setPasswordInput(t);
                    setUnlockError('');
                  }}
                  placeholder="Enter vault password"
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry={!showUnlockPass}
                  onSubmitEditing={handlePasswordUnlock}
                  style={[styles.inputFlex, { color: theme.text }]}
                />
                <Pressable onPress={() => setShowUnlockPass((v) => !v)} hitSlop={8}>
                  {showUnlockPass ? (
                    <EyeOff size={18} color={theme.textMuted} />
                  ) : (
                    <Eye size={18} color={theme.textMuted} />
                  )}
                </Pressable>
              </View>

              {unlockError ? <Text style={styles.errorText}>{unlockError}</Text> : null}

              <Pressable
                onPress={handlePasswordUnlock}
                disabled={submitting}
                style={[
                  styles.primaryBtn,
                  { backgroundColor: theme.primaryBtnBg, opacity: submitting ? 0.6 : 1 },
                ]}
              >
                <Text style={[styles.primaryBtnText, { color: theme.primaryBtnText }]}>
                  Unlock with Password
                </Text>
              </Pressable>

              <View style={styles.dividerRow}>
                <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
                <Text style={[styles.dividerText, { color: theme.textMuted }]}>OR</Text>
                <View style={[styles.dividerLine, { backgroundColor: theme.border }]} />
              </View>

              <Pressable
                onPress={handleFingerprintUnlock}
                disabled={submitting}
                style={[
                  styles.bioUnlockBtn,
                  { backgroundColor: theme.surfaceMuted, opacity: submitting ? 0.6 : 1 },
                ]}
              >
                <Fingerprint size={18} color="#10B981" />
                <Text style={[styles.bioUnlockText, { color: theme.text }]}>
                  Unlock with Fingerprint
                </Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// === 5. Component Styles ===
const styles = StyleSheet.create({
  centerContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 18,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    gap: 20,
  },
  headerBlock: {
    alignItems: 'center',
    gap: 8,
  },
  iconBox: {
    width: 54,
    height: 54,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 18,
  },
  form: {
    gap: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  inputRow: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inputFlex: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 10,
  },
  singleInput: {
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  bioToggleBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bioToggleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  bioTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  bioSub: {
    fontSize: 11,
    marginTop: 1,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  primaryBtn: {
    minHeight: 48,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 2,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 11,
    fontWeight: '700',
  },
  bioUnlockBtn: {
    minHeight: 48,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bioUnlockText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/gates/VaultGate.js)
 * ============================================================================
 * - Dual-Flow Gate (`!hasPassword` vs `hasPassword`): Handles initial Vault password creation and subsequent unlocks inside one reusable component.
 * - Dependency Injection via Props (`onSetup`, `onUnlockPassword`, `onUnlockFingerprint`): Allows `AccountScreen` and `SavingsScreen` to share the same gate cleanly.
 * - `isBiometricSupported` (`services/vaultAuth.js`): Checks native hardware & OS biometric enrollment asynchronously on mount.
 * ============================================================================
 */
