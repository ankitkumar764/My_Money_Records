/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/AccountScreen.js
 * Layer: Layer 6 — Feature Screens (Vault Protected)
 *
 * MOTO:
 * Display the vault-guarded Account balance combining manual credits/debits
 * with optional synced goal spending, auto-locking whenever the user leaves
 * the tab via `useFocusEffect`.
 * ============================================================================
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Fingerprint,
  Landmark,
  Lock,
  Minus,
  Plus,
  Target,
  Trash2,
} from 'lucide-react-native';
import { VaultGate } from '../components/gates/VaultGate';
import { AccountEntryModal } from '../components/modals/AccountEntryModal';
import { ConfirmDialog } from '../components/ui/Modal';
import { useFinance } from '../hooks/useFinance';
import { isBiometricSupported } from '../services/vaultAuth';
import { formatCurrency, formatReadableDate } from '../utils/format';

// === 1. Vault-Protected Account Ledger Screen ===
export default function AccountScreen() {
  const {
    db,
    theme,
    accountStats,
    deleteAccountEntry,
    accountUnlocked,
    setupAccountAuth,
    unlockAccountWithPassword,
    unlockAccountWithFingerprint,
    enableSavingsFingerprint,
    lockAccount,
    updateSettings,
    pushToast,
  } = useFinance();

  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [entryMode, setEntryMode] = useState('add');
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [enrollingBio, setEnrollingBio] = useState(false);

  // === 2. Biometric Check & Auto-Lock on Tab Blur ===
  useEffect(() => {
    isBiometricSupported().then(setBiometricAvailable);
  }, []);

  useFocusEffect(
    useCallback(() => {
      return () => {
        lockAccount();
      };
    }, [lockAccount])
  );

  const currency = db.settings.currency;

  // === 3. Combined Activity Timeline (Manual + Synced Goal Expenses) ===
  const combinedActivity = useMemo(() => {
    const items = db.accountEntries.map((entry) => ({
      kind: 'manual',
      id: entry.id,
      type: entry.type,
      amount: entry.amount,
      title: entry.description,
      subtitle: `${
        entry.type === 'add' ? 'Added to Account' : 'Deducted from Account'
      } · ${formatReadableDate(entry.date)}`,
      date: entry.date,
      sortKey: `${entry.date}T${entry.createdAt}`,
      entry,
    }));

    if (db.settings.syncGoalExpensesToAccount) {
      for (const exp of db.expenses) {
        const goal = db.goals.find((g) => g.id === exp.goalId);
        const cat = db.categories.find((c) => c.id === exp.categoryId);
        items.push({
          kind: 'goal',
          id: `goal_exp_${exp.id}`,
          type: 'deduct',
          amount: exp.amount,
          title: exp.description || cat?.name || 'Goal Expense',
          subtitle: `Goal${goal ? ` (${goal.name})` : ''} · ${formatReadableDate(exp.date)}`,
          date: exp.date,
          sortKey: `${exp.date}T${exp.time || '00:00'}${exp.createdAt}`,
        });
      }
    }

    return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey));
  }, [
    db.accountEntries,
    db.expenses,
    db.goals,
    db.categories,
    db.settings.syncGoalExpensesToAccount,
  ]);

  // === 4. Vault Lock Guard ===
  if (!accountUnlocked) {
    return (
      <VaultGate
        mode="account"
        onSetup={setupAccountAuth}
        onUnlockPassword={unlockAccountWithPassword}
        onUnlockFingerprint={unlockAccountWithFingerprint}
      />
    );
  }

  const isNegative = accountStats.totalBalance < 0;

  const openModal = (mode) => {
    setEntryMode(mode);
    setEntryModalOpen(true);
  };

  const handleEnrollFingerprint = async () => {
    setEnrollingBio(true);
    const res = await enableSavingsFingerprint();
    setEnrollingBio(false);
    if (!res.ok) pushToast(res.error ?? 'Could not enable fingerprint.', 'warning');
  };

  // === 5. Render Account Balance Hero & Activity Feed ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]}>Account</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Your total balance across additions, deductions, and goal spending.
          </Text>
        </View>
        <Pressable
          onPress={lockAccount}
          style={[
            styles.lockBtn,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Lock size={14} color={theme.text} />
          <Text style={[styles.lockBtnText, { color: theme.text }]}>Lock</Text>
        </Pressable>
      </View>

      {/* Hero Matte Obsidian Card */}
      <View style={[styles.obsidianCard, { backgroundColor: theme.obsidian }]}>
        <View
          style={[
            styles.topStrip,
            { backgroundColor: isNegative ? '#F43F5E' : '#10B981' },
          ]}
        />
        <View style={styles.metaRow}>
          <Landmark size={15} color="#34D399" />
          <Text style={styles.metaText}>Total Available Balance</Text>
        </View>

        <Text
          style={[
            styles.heroBalance,
            { color: isNegative ? '#FB7185' : '#FFFFFF' },
          ]}
        >
          {formatCurrency(accountStats.totalBalance, currency)}
        </Text>
        <Text style={styles.heroSub}>
          {db.settings.syncGoalExpensesToAccount
            ? 'Automatically adjusts whenever Goal expenses are added, edited, or removed'
            : 'Manual Account balance only (Goal expense sync paused)'}
        </Text>

        <View style={styles.heroBtnsRow}>
          <Pressable onPress={() => openModal('deduct')} style={styles.heroGhostBtn}>
            <Minus size={15} color="#FFFFFF" />
            <Text style={styles.heroGhostText}>Deduct</Text>
          </Pressable>
          <Pressable onPress={() => openModal('add')} style={styles.heroWhiteBtn}>
            <Plus size={16} color="#111111" />
            <Text style={styles.heroWhiteText}>Add Money</Text>
          </Pressable>
        </View>

        <View style={styles.tilesGrid}>
          <View style={[styles.tileBox, { width: '100%' }]}>
            <Text style={styles.tileLabel}>Total Added</Text>
            <Text style={[styles.tileVal, { color: '#34D399' }]}>
              +{formatCurrency(accountStats.totalAdded, currency)}
            </Text>
          </View>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Manual Deducted</Text>
            <Text style={styles.tileVal}>
              -{formatCurrency(accountStats.totalManualDeducted, currency)}
            </Text>
          </View>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Goal Deductions</Text>
            <Text style={styles.tileVal}>
              -{formatCurrency(accountStats.totalGoalExpenses, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* Sync Toggle */}
      <View
        style={[
          styles.settingCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.settingLeft}>
          <Target size={17} color={theme.text} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.settingTitle, { color: theme.text }]}>
              Sync Goal Spending with Account Balance
            </Text>
            <Text style={[styles.settingSub, { color: theme.textMuted }]}>
              Reflect every expense added or reduced in your Goals
            </Text>
          </View>
        </View>
        <Switch
          value={db.settings.syncGoalExpensesToAccount}
          onValueChange={(v) => updateSettings({ syncGoalExpensesToAccount: v })}
          trackColor={{ false: theme.borderStrong, true: '#16A34A' }}
          thumbColor="#FFFFFF"
        />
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
                Link device biometrics to unlock Account &amp; Savings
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

      {/* Account Activity Ledger */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={[styles.sectionHeader, { borderBottomColor: theme.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>Account Activity</Text>
          <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
            {combinedActivity.length}{' '}
            {combinedActivity.length === 1 ? 'entry' : 'entries'} affecting your balance
          </Text>
        </View>

        {combinedActivity.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No account transactions yet
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Add your current balance or record deposits and deductions anytime.
            </Text>
            <Pressable
              onPress={() => openModal('add')}
              style={[styles.mutedBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.mutedBtnText, { color: theme.text }]}>
                Add Initial Balance
              </Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {combinedActivity.map((item, idx) => {
              const isAdd = item.type === 'add';
              return (
                <View
                  key={item.id}
                  style={[
                    styles.itemRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                  ]}
                >
                  <View style={styles.itemLeft}>
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: isAdd
                            ? 'rgba(16, 185, 129, 0.14)'
                            : theme.surfaceMuted,
                        },
                      ]}
                    >
                      {isAdd ? (
                        <ArrowDownLeft size={16} color="#10B981" />
                      ) : item.kind === 'goal' ? (
                        <Target size={16} color={theme.text} />
                      ) : (
                        <ArrowUpRight size={16} color={theme.text} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Text style={[styles.itemMeta, { color: theme.textMuted }]} numberOfLines={1}>
                        {item.subtitle}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemRight}>
                    <Text
                      style={[
                        styles.itemAmount,
                        { color: isAdd ? '#10B981' : theme.text },
                      ]}
                    >
                      {isAdd ? '+' : '-'}
                      {formatCurrency(item.amount, currency)}
                    </Text>
                    {item.kind === 'manual' ? (
                      <Pressable
                        onPress={() => setConfirmDelete(item.entry)}
                        style={styles.deleteBtn}
                      >
                        <Trash2 size={15} color={theme.textMuted} />
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <AccountEntryModal
        visible={entryModalOpen}
        onClose={() => setEntryModalOpen(false)}
        initialMode={entryMode}
      />

      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && deleteAccountEntry(confirmDelete.id)}
        title="Remove Account Entry"
        description={`Remove "${confirmDelete?.description}" (${
          confirmDelete ? formatCurrency(confirmDelete.amount, currency) : ''
        })? Your total balance will update automatically.`}
        confirmLabel="Remove"
        tone="danger"
      />
    </ScrollView>
  );
}

// === 6. Screen Styles ===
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
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 6,
  },
  heroSub: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 4,
    lineHeight: 17,
  },
  heroBtnsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  heroGhostBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroGhostText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroWhiteBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  heroWhiteText: {
    color: '#111111',
    fontSize: 13,
    fontWeight: '800',
  },
  tilesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  tileBox: {
    width: '48.5%',
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  tileLabel: {
    color: '#A1A1AA',
    fontSize: 11,
  },
  tileVal: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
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
 * IMPORTANT KEYWORDS & CONCEPTS (screens/AccountScreen.js)
 * ============================================================================
 * - `useFocusEffect` (`expo-router`): Runs its cleanup return callback on screen blur to auto-lock the Account Vault immediately.
 * - `combinedActivity` (`useMemo`): Merges manual account transfers with synced Goal expenses sorted newest-first.
 * - `<VaultGate mode="account" />`: Blocks rendering sensitive balance figures until password or biometric verification passes.
 * ============================================================================
 */
