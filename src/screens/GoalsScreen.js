/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/GoalsScreen.js
 * Layer: Layer 6 — Feature Screens
 *
 * MOTO:
 * List all created date-range spending goals sorted by status (`active`,
 * `upcoming`, `ended`), letting users create, edit, delete, deduct from, or
 * promote any goal onto the Home dashboard.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Edit3, Minus, Plus, Target, Trash2 } from 'lucide-react-native';
import { ConfirmDialog } from '../components/ui/Modal';
import { useFinance } from '../hooks/useFinance';
import { formatCurrency, formatShortDate } from '../utils/format';

// === 1. Date-Range Goals Manager Screen ===
export default function GoalsScreen() {
  const router = useRouter();
  const {
    db,
    theme,
    goalProgressList,
    setSelectedGoalId,
    deleteGoal,
    openGoalModal,
    openDeductExpense,
  } = useFinance();

  const [confirmDelete, setConfirmDelete] = useState(null);
  const currency = db.settings.currency;

  // === 2. Render Goal Cards & Quick Actions ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]}>Date-Range Goals</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Create limited-day goals between any start and end dates and track remaining money.
          </Text>
        </View>
        <Pressable
          onPress={() => openGoalModal(null)}
          style={[styles.newBtn, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Plus size={15} color={theme.isDark ? '#10B981' : '#34D399'} />
          <Text style={[styles.newBtnText, { color: theme.primaryBtnText }]}>New Goal</Text>
        </Pressable>
      </View>

      {goalProgressList.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={[styles.emptyIconBox, { backgroundColor: theme.surfaceMuted }]}>
            <Target size={24} color={theme.text} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>No date-range goals yet</Text>
          <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
            Set a spending limit for 7 days, 15 days, or custom dates so you always know how much you can safely spend each day.
          </Text>
          <Pressable
            onPress={() => openGoalModal(null)}
            style={[styles.createBtn, { backgroundColor: theme.primaryBtnBg }]}
          >
            <Text style={[styles.createBtnText, { color: theme.primaryBtnText }]}>
              Create First Goal
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.list}>
          {goalProgressList.map((gp) => {
            const pct = Math.min(100, Math.round(gp.percentUsed));
            const isOver = gp.remaining < 0;
            const isWarn = !isOver && gp.percentUsed >= 85;
            const barColor = isOver ? '#DC2626' : isWarn ? '#D97706' : '#16A34A';

            return (
              <View
                key={gp.goal.id}
                style={[
                  styles.card,
                  { backgroundColor: theme.card, borderColor: theme.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.goalName, { color: theme.text }]} numberOfLines={1}>
                      {gp.goal.name}
                    </Text>
                    <View style={styles.dateRow}>
                      <Calendar size={13} color={theme.text} />
                      <Text style={[styles.dateText, { color: theme.textMuted }]}>
                        {formatShortDate(gp.goal.startDate)} – {formatShortDate(gp.goal.endDate)} ·{' '}
                        {gp.status === 'active'
                          ? `${gp.daysRemaining}d left`
                          : gp.status === 'upcoming'
                          ? 'Upcoming'
                          : 'Ended'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.cardIcons}>
                    <Pressable onPress={() => openGoalModal(gp.goal)} style={styles.iconBtn}>
                      <Edit3 size={16} color={theme.textMuted} />
                    </Pressable>
                    <Pressable onPress={() => setConfirmDelete(gp.goal)} style={styles.iconBtn}>
                      <Trash2 size={16} color={theme.textMuted} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.metricsRow}>
                  <Text
                    style={[
                      styles.remValue,
                      { color: isOver ? '#DC2626' : theme.text },
                    ]}
                  >
                    {formatCurrency(gp.remaining, currency)}{' '}
                    <Text style={[styles.remLabel, { color: theme.textMuted }]}>left</Text>
                  </Text>
                  <Text style={[styles.ratioText, { color: theme.textMuted }]}>
                    {formatCurrency(gp.spent, currency)} /{' '}
                    {formatCurrency(gp.goal.totalAmount, currency)}
                  </Text>
                </View>

                <View style={[styles.barTrack, { backgroundColor: theme.surfaceMuted }]}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: barColor }]} />
                </View>

                <Text style={[styles.paceText, { color: theme.textMuted }]}>
                  {gp.paceMessage}
                </Text>

                <View style={[styles.cardActions, { borderTopColor: theme.border }]}>
                  <Pressable
                    onPress={() => {
                      setSelectedGoalId(gp.goal.id);
                      router.navigate('/');
                    }}
                    style={[styles.dashBtn, { backgroundColor: theme.surfaceMuted }]}
                  >
                    <Text style={[styles.dashBtnText, { color: theme.text }]}>
                      Open Dashboard
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => openDeductExpense(null, gp.goal.id)}
                    style={[styles.deductBtn, { backgroundColor: theme.primaryBtnBg }]}
                  >
                    <Minus size={14} color={theme.primaryBtnText} />
                    <Text style={[styles.deductBtnText, { color: theme.primaryBtnText }]}>
                      Deduct
                    </Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && deleteGoal(confirmDelete.id)}
        title="Delete Goal"
        description={`Delete "${confirmDelete?.name}" and its deducted expenses?`}
        confirmLabel="Delete"
        tone="danger"
      />
    </ScrollView>
  );
}

// === 3. Screen Styles ===
const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 16,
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
  newBtn: {
    minHeight: 40,
    paddingHorizontal: 13,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  newBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  createBtn: {
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: 12,
    justifyContent: 'center',
    marginTop: 4,
  },
  createBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  list: {
    gap: 14,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  goalName: {
    fontSize: 17,
    fontWeight: '800',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  dateText: {
    fontSize: 12,
  },
  cardIcons: {
    flexDirection: 'row',
    gap: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 4,
  },
  remValue: {
    fontSize: 22,
    fontWeight: '800',
  },
  remLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  ratioText: {
    fontSize: 12,
  },
  barTrack: {
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  paceText: {
    fontSize: 12,
    lineHeight: 17,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    marginTop: 2,
  },
  dashBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dashBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  deductBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deductBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/GoalsScreen.js)
 * ============================================================================
 * - `goalProgressList`: Pre-sorted array (`active -> upcoming -> ended`) derived via `useMemo` inside `FinanceContext`.
 * - Cross-Tab Focus (`setSelectedGoalId` + `router.navigate('/')`): Promotes any chosen goal to Home immediately.
 * - `openGoalModal` / `openDeductExpense`: Reuses the shared global modals mounted in `app/_layout.js`.
 * ============================================================================
 */
