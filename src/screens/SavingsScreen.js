/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/SavingsScreen.js
 * Layer: Layer 6 — Feature Screens (Vault Protected)
 *
 * MOTO:
 * Display the vault-guarded Savings total, source-tagged saving deposits,
 * fingerprint quick-enroll banner, and AddSavingModal flow while auto-locking
 * whenever the user switches away from this tab.
 * ============================================================================
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { ArrowDownLeft, Fingerprint, Lock, PiggyBank, Plus, Trash2 } from 'lucide-react-native';
import { VaultGate } from '../components/gates/VaultGate';
import { AddSavingModal } from '../components/modals/AddSavingModal';
import { ConfirmDialog } from '../components/ui/Modal';
import { useFinance } from '../hooks/useFinance';
import { isBiometricSupported } from '../services/vaultAuth';
import { formatCurrency, formatReadableDate } from '../utils/format';

// === 1. Vault-Protected Savings Stash Screen ===
export default function SavingsScreen() {
  const {
    db,
    theme,
    totalSavings,
    deleteSaving,
    savingsUnlocked,
    setupSavingsAuth,
    unlockSavingsWithPassword,
    unlockSavingsWithFingerprint,
    enableSavingsFingerprint,
    lockSavings,
    pushToast,
  } = useFinance();

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [enrollingBio, setEnrollingBio] = useState(false);

  // === 2. Biometric Check & Auto-Lock on Tab Blur ===
  useEffect(() => {
    isBiometricSupported().then(setBiometricAvailable);
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        lockSavings();
      };
    }, [lockSavings])
  );

  // === 3. Vault Lock Guard ===
  if (!savingsUnlocked) {
    return (
      <VaultGate
        mode="savings"
        onSetup={setupSavingsAuth}
        onUnlockPassword={unlockSavingsWithPassword}
        onUnlockFingerprint={unlockSavingsWithFingerprint}
      />
    );
  }

  const currency = db.settings.currency;
  const sortedSavings = [...db.savings].sort((a, b) =>
    `${b.date}${b.createdAt}`.localeCompare(`${a.date}${a.createdAt}`)
  );

  const handleEnrollFingerprint = async () => {
    setEnrollingBio(true);
    const res = await enableSavingsFingerprint();
    setEnrollingBio(false);
    if (!res.ok) pushToast(res.error ?? 'Could not enable fingerprint.', 'warning');
  };

  // === 4. Render Savings Hero & Deposit History ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]}>Savings</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Add money you&apos;ve set aside and track where it was deducted from.
          </Text>
        </View>
        <Pressable
          onPress={lockSavings}
          style={[
            styles.lockBtn,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Lock size={14} color={theme.text} />
          <Text style={[styles.lockBtnText, { color: theme.text }]}>Lock</Text>
        </Pressable>
      </View>

      {/* Hero Obsidian Card */}
      <View style={[styles.obsidianCard, { backgroundColor: theme.obsidian }]}>
        <View style={styles.topStrip} />
        <View style={styles.metaRow}>
          <PiggyBank size={15} color="#34D399" />
          <Text style={styles.metaText}>Total Savings</Text>
        </View>
        <Text style={styles.heroBalance}>{formatCurrency(totalSavings, currency)}</Text>
        <Text style={styles.heroSub}>
          {sortedSavings.length} {sortedSavings.length === 1 ? 'deposit' : 'deposits'} saved
        </Text>
        <Pressable onPress={() => setAddModalOpen(true)} style={styles.heroWhiteBtn}>
          <Plus size={16} color="#111111" />
          <Text style={styles.heroWhiteText}>Add Money</Text>
        </Pressable>
      </View>

      {biometricAvailable && !db.settings.savingsBiometricEnabled ? (
        <View
          style={[
            styles.settingCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={styles.settingLeft}>
            <Fingerprint size={18} color="#10B981" />
            <View style={{ flex: 1 }}>
              <Text style={[styles.settingTitle, { color: theme.text }]}>
                Unlock faster with Fingerprint
              </Text>
              <Text style={[styles.settingSub, { color: theme.textMuted }]}>
                Link device biometrics to open Savings with one touch
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleEnrollFingerprint}
            disabled={enrollingBio}
            style={[styles.enableBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Text style={[styles.enableBtnText, { color: theme.text }]}>Enable</Text>
          </Pressable>
        </View>
      ) : null}

      {/* Saving Deposits Ledger */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={[styles.sectionHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Saving Deposits</Text>
          <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
            Every deposit shows where it was deducted from
          </Text>
        </View>

        {sortedSavings.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No savings added yet</Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Tap &ldquo;Add Money&rdquo; to record an amount you saved and where it came from.
            </Text>
            <Pressable
              onPress={() => setAddModalOpen(true)}
              style={[styles.mutedBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.mutedBtnText, { color: theme.text }]}>Add First Saving</Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {sortedSavings.map((entry, idx) => (
              <View
                key={entry.id}
                style={[
                  styles.itemRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                ]}
              >
                <View style={styles.itemLeft}>
                  <View style={styles.badge}>
                    <ArrowDownLeft size={16} color="#10B981" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                      {entry.description || `Saved from ${entry.source}`}
                    </Text>
                    <Text style={[styles.itemMeta, { color: theme.textMuted }]} numberOfLines={1}>
                      Deducted from {entry.source} · {formatReadableDate(entry.date)}
                    </Text>
                  </View>
                </View>

                <View style={styles.itemRight}>
                  <Text style={styles.itemAmount}>
                    +{formatCurrency(entry.amount, currency)}
                  </Text>
                  <Pressable onPress={() => setConfirmDelete(entry)} style={styles.deleteBtn}>
                    <Trash2 size={15} color={theme.textMuted} />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>

      <AddSavingModal visible={addModalOpen} onClose={() => setAddModalOpen(false)} />

      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && deleteSaving(confirmDelete.id)}
        title="Remove Saving Entry"
        description={`Remove ${
          confirmDelete ? formatCurrency(confirmDelete.amount, currency) : ''
        } saved from "${confirmDelete?.source}"?`}
        confirmLabel="Remove"
        tone="danger"
      />
    </ScrollView>
  );
}

// === 5. Screen Styles ===
const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 15,
    paddingBottom: 28,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  h1: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  lockBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  obsidianCard: {
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    position: 'relative',
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#10B981',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
  },
  heroBalance: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  heroSub: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 4,
  },
  heroWhiteBtn: {
    minHeight: 46,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 16,
  },
  heroWhiteText: {
    color: '#111111',
    fontSize: 14,
    fontWeight: '800',
  },
  settingCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  settingSub: {
    fontSize: 11,
    marginTop: 1,
  },
  enableBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  enableBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  sectionCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 1,
  },
  emptySection: {
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  mutedBtn: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: 11,
    justifyContent: 'center',
    marginTop: 4,
  },
  mutedBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  itemRow: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    flex: 1,
  },
  badge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  itemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemAmount: {
    color: '#10B981',
    fontSize: 14,
    fontWeight: '800',
  },
  deleteBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/SavingsScreen.js)
 * ============================================================================
 * - `useFocusEffect` (`expo-router`): Auto-locks the Savings Vault whenever navigation leaves this tab.
 * - `<VaultGate mode="savings" />`: Shared password + biometric gate reused seamlessly across Account & Savings.
 * - Source Tracking (`entry.source`): Shows where each deposit originated (`Pocket Money`, `15-Day Allowance`, etc.).
 * ============================================================================
 */
