/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/gates/OnboardingGate.js
 * Layer: Layer 5 — Launch & First-Run Gate Components
 *
 * MOTO:
 * Guide first-time users through setting their currency, optional profile name,
 * and first date-range spending goal—with a live safe-daily preview or one-tap
 * sample dataset option.
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CheckCircle2 } from 'lucide-react-native';
import { CURRENCIES } from '../../constants/defaults';
import { useFinance } from '../../hooks/useFinance';
import { addDays, diffDaysInclusive, formatCurrency, getTodayDate } from '../../utils/format';
import { BrandLockup } from '../ui/BrandLogo';

// === 1. First-Run Onboarding Gate ===
export function OnboardingGate() {
  const { theme, completeOnboarding } = useFinance();
  const today = getTodayDate();

  const [userName, setUserName] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [goalName, setGoalName] = useState('15-Day Allowance');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(addDays(today, 14));
  const [goalAmount, setGoalAmount] = useState('3000');

  // === 2. Derived Live Safe Daily Preview ===
  const days = endDate >= startDate ? diffDaysInclusive(startDate, endDate) : 1;
  const amtNum = Number(goalAmount) || 0;
  const dailyAmt = days > 0 && amtNum > 0 ? amtNum / days : 0;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.onboardScroll}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.onboardCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.onboardHero, { backgroundColor: theme.obsidian }]}>
              <View style={styles.emeraldStrip} />
              <BrandLockup variant="inverse" subtitle="Smart Money Ledger" />
              <Text style={styles.onboardHeroDesc}>
                Set a spending goal between two dates. Deduct daily expenses. Stay on track.
              </Text>
            </View>

            <View style={styles.onboardBody}>
              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>Goal Name</Text>
                <TextInput
                  value={goalName}
                  onChangeText={setGoalName}
                  placeholder="e.g., 15-Day Allowance"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.borderStrong,
                      color: theme.text,
                    },
                  ]}
                />
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>
                  Your Name (Optional)
                </Text>
                <TextInput
                  value={userName}
                  onChangeText={setUserName}
                  placeholder="e.g., Aarav"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.borderStrong,
                      color: theme.text,
                    },
                  ]}
                />
              </View>

              <View style={styles.twoCol}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>Start Date</Text>
                  <TextInput
                    value={startDate}
                    onChangeText={setStartDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        borderColor: theme.borderStrong,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: theme.textMuted }]}>
                    End Date ({days}d)
                  </Text>
                  <TextInput
                    value={endDate}
                    onChangeText={setEndDate}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={theme.textMuted}
                    style={[
                      styles.input,
                      {
                        backgroundColor: theme.surfaceSubtle,
                        borderColor: theme.borderStrong,
                        color: theme.text,
                      },
                    ]}
                  />
                </View>
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>Goal Amount</Text>
                <TextInput
                  value={goalAmount}
                  onChangeText={(t) => setGoalAmount(t.replace(/[^0-9.]/g, ''))}
                  keyboardType="decimal-pad"
                  placeholder="3000"
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.input,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.borderStrong,
                      color: theme.text,
                      fontWeight: '800',
                    },
                  ]}
                />
              </View>

              <View>
                <Text style={[styles.label, { color: theme.textMuted }]}>Currency</Text>
                <View style={styles.currRow}>
                  {CURRENCIES.map((c) => {
                    const active = currency === c;
                    return (
                      <Pressable
                        key={c}
                        onPress={() => setCurrency(c)}
                        style={[
                          styles.currChip,
                          {
                            backgroundColor: active ? theme.primaryBtnBg : theme.surfaceSubtle,
                            borderColor: active ? theme.primaryBtnBg : theme.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.currText,
                            { color: active ? theme.primaryBtnText : theme.text },
                          ]}
                        >
                          {c}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {dailyAmt > 0 ? (
                <View style={[styles.allowanceBox, { backgroundColor: theme.surfaceMuted }]}>
                  <CheckCircle2 size={16} color="#10B981" />
                  <Text style={[styles.allowanceText, { color: theme.text }]}>
                    Safe daily allowance: {formatCurrency(dailyAmt, currency)}/day for {days} days
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={() =>
                  completeOnboarding({
                    userName,
                    currency,
                    goalName,
                    startDate,
                    endDate,
                    goalAmount: amtNum,
                    useSampleData: false,
                  })
                }
                style={[styles.primaryBtn, { backgroundColor: theme.primaryBtnBg }]}
              >
                <Text style={[styles.primaryBtnText, { color: theme.primaryBtnText }]}>
                  Start Tracking Goal
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  completeOnboarding({
                    userName,
                    currency,
                    goalName,
                    startDate,
                    endDate,
                    goalAmount: amtNum,
                    useSampleData: true,
                  })
                }
                style={[styles.secondaryBtn, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={[styles.secondaryBtnText, { color: theme.text }]}>
                  Try With Sample 15-Day Data
                </Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// === 3. Component Styles ===
const styles = StyleSheet.create({
  safe: {
    flex: 1,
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
  secondaryBtn: {
    width: '100%',
    minHeight: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  onboardScroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 16,
  },
  onboardCard: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  onboardHero: {
    padding: 22,
    gap: 10,
    position: 'relative',
  },
  emeraldStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#10B981',
  },
  onboardHeroDesc: {
    color: '#A1A1AA',
    fontSize: 13,
    lineHeight: 19,
  },
  onboardBody: {
    padding: 20,
    gap: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  currRow: {
    flexDirection: 'row',
    gap: 8,
  },
  currChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currText: {
    fontSize: 12,
    fontWeight: '700',
  },
  allowanceBox: {
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  allowanceText: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/gates/OnboardingGate.js)
 * ============================================================================
 * - First-Run Setup Gate: Shown automatically at root until `db.settings.onboardingCompleted` turns true.
 * - Live Safe Allowance Preview (`dailyAmt`): Divides `amtNum` by `diffDaysInclusive(startDate, endDate)` dynamically on every keystroke.
 * - Centralized `CURRENCIES`: Imported from `constants/defaults.js` rather than hardcoded locally.
 * - `completeOnboarding({ useSampleData })`: Lets new users test immediately with realistic pre-populated data or start cleanly.
 * ============================================================================
 */
