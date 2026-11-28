/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/HomeScreen.js
 * Layer: Layer 6 — Feature Screens
 *
 * MOTO:
 * Display the active date-range goal overview—hero remaining balance, pace
 * progress bar, 4 daily allowance KPI tiles, horizontal goal switcher, and
 * recent deductions feed with inline edit/delete actions.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowRight, Calendar, Edit3, Minus, Plus, Target, Trash2 } from 'lucide-react-native';
import { ConfirmDialog } from '../components/ui/Modal';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { resolveJewelColor } from '../constants/theme';
import { useFinance } from '../hooks/useFinance';
import {
  formatCurrency,
  formatReadableDate,
  formatShortDate,
  formatTime12h,
} from '../utils/format';

// === 1. Home Goal Overview Screen ===
export default function HomeScreen() {
  const router = useRouter();
  const {
    db,
    theme,
    goalProgressList,
    primaryGoal,
    setSelectedGoalId,
    deleteExpense,
    openDeductExpense,
    openGoalModal,
  } = useFinance();

  const [confirmDeleteExp, setConfirmDeleteExp] = useState(null);
  const currency = db.settings.currency;

  // === 2. Empty State When No Goals Exist ===
  if (!primaryGoal) {
    return (
      <ScrollView
        style={{ flex: 1, backgroundColor: theme.bg }}
        contentContainerStyle={styles.container}
      >
        <View>
          <Text style={[styles.h1, { color: theme.text }]}>
            {db.settings.userName ? `Hi, ${db.settings.userName}` : 'MyMoney'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Set a spending goal between two dates to start tracking daily deductions.
          </Text>
        </View>

        <View
          style={[
            styles.emptyCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <View style={[styles.emptyIconBox, { backgroundColor: theme.surfaceMuted }]}>
            <Target size={28} color={theme.text} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>
            Create your first date-range goal
          </Text>
          <Text style={[styles.emptyDesc, { color: theme.textMuted }]}>
            Pick a start date, end date, and target amount. Every daily expense you log deducts straight from this goal.
          </Text>
          <Pressable
            onPress={() => openGoalModal(null)}
            style={[styles.emptyBtn, { backgroundColor: theme.primaryBtnBg }]}
          >
            <Plus size={16} color={theme.primaryBtnText} />
            <Text style={[styles.emptyBtnText, { color: theme.primaryBtnText }]}>
              Set Date-Range Goal
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  // === 3. Pace Status Tokens & Recent Slices ===
  const pct = Math.min(100, Math.round(primaryGoal.percentUsed));
  const isOver = primaryGoal.remaining < 0;
  const isWarn = !isOver && primaryGoal.percentUsed >= 85;
  const heroAccent = isOver ? '#F43F5E' : isWarn ? '#F59E0B' : '#10B981';
  const barColor = isOver ? '#EF4444' : isWarn ? '#F59E0B' : '#22C55E';
  const recentDeductions = primaryGoal.expenses.slice(0, 8);

  // === 4. Render Active Goal Hero Card & Deductions Feed ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]} numberOfLines={1}>
            {db.settings.userName ? `Hi, ${db.settings.userName}` : 'Goal Overview'}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            {primaryGoal.paceMessage}
          </Text>
        </View>
        <Pressable
          onPress={() => openGoalModal(null)}
          style={[
            styles.newGoalBtn,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Plus size={14} color="#10B981" />
          <Text style={[styles.newGoalBtnText, { color: theme.text }]}>New Goal</Text>
        </Pressable>
      </View>

      {/* Goal Switcher */}
      {goalProgressList.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.switcherRow}>
            {goalProgressList.map((gp) => {
              const active = gp.goal.id === primaryGoal.goal.id;
              return (
                <Pressable
                  key={gp.goal.id}
                  onPress={() => setSelectedGoalId(gp.goal.id)}
                  style={[
                    styles.switcherChip,
                    {
                      backgroundColor: active ? theme.primaryBtnBg : theme.card,
                      borderColor: active ? theme.primaryBtnBg : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.switcherText,
                      { color: active ? theme.primaryBtnText : theme.textMuted },
                    ]}
                  >
                    {gp.goal.name} · {formatShortDate(gp.goal.startDate)}–
                    {formatShortDate(gp.goal.endDate)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {/* Hero Matte Obsidian Card */}
      <View style={[styles.obsidianCard, { backgroundColor: theme.obsidian }]}>
        <View style={[styles.topStrip, { backgroundColor: heroAccent }]} />

        <View style={styles.heroMetaRow}>
          <Calendar size={14} color="#34D399" />
          <Text style={styles.heroMetaText} numberOfLines={1}>
            {primaryGoal.goal.name} · {formatShortDate(primaryGoal.goal.startDate)} –{' '}
            {formatShortDate(primaryGoal.goal.endDate)} ({primaryGoal.totalDays}d)
          </Text>
        </View>

        <Text style={styles.heroLabel}>Remaining in Goal</Text>
        <Text
          style={[
            styles.heroBalance,
            { color: isOver ? '#FB7185' : '#FFFFFF' },
          ]}
        >
          {formatCurrency(primaryGoal.remaining, currency)}
        </Text>
        <Text style={styles.heroSub}>
          {formatCurrency(primaryGoal.spent, currency)} deducted of{' '}
          {formatCurrency(primaryGoal.goal.totalAmount, currency)} (
          {Math.round(primaryGoal.percentUsed)}%)
        </Text>

        <View style={styles.heroBtnsRow}>
          <Pressable
            onPress={() => openGoalModal(primaryGoal.goal)}
            style={styles.heroGhostBtn}
          >
            <Text style={styles.heroGhostText}>Edit Goal</Text>
          </Pressable>
          <Pressable
            onPress={() => openDeductExpense(null, primaryGoal.goal.id)}
            style={styles.heroWhiteBtn}
          >
            <Minus size={16} color="#111111" />
            <Text style={styles.heroWhiteText}>Deduct</Text>
          </Pressable>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${pct}%`, backgroundColor: barColor },
            ]}
          />
        </View>

        {/* 4 Metric Tiles */}
        <View style={styles.tilesGrid}>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Days Left</Text>
            <Text style={styles.tileVal}>
              {primaryGoal.daysRemaining} / {primaryGoal.totalDays}
            </Text>
          </View>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Safe / Day</Text>
            <Text style={[styles.tileVal, { color: '#34D399' }]}>
              {formatCurrency(primaryGoal.safeDailyAllowance, currency)}
            </Text>
          </View>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Spent Today</Text>
            <Text style={styles.tileVal}>
              {formatCurrency(primaryGoal.todaySpent, currency)}
            </Text>
          </View>
          <View style={styles.tileBox}>
            <Text style={styles.tileLabel}>Avg / Day</Text>
            <Text style={styles.tileVal}>
              {formatCurrency(primaryGoal.averageDailySpend, currency)}
            </Text>
          </View>
        </View>
      </View>

      {/* Recent Deductions */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={[styles.sectionHeader, { borderBottomColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>Daily Deductions</Text>
            <Text style={[styles.sectionSub, { color: theme.textMuted }]} numberOfLines={1}>
              {primaryGoal.expenses.length}{' '}
              {primaryGoal.expenses.length === 1 ? 'expense' : 'expenses'} deducted from{' '}
              {primaryGoal.goal.name}
            </Text>
          </View>
          {primaryGoal.expenses.length > 0 ? (
            <Pressable
              onPress={() => router.navigate('/history')}
              style={styles.linkBtn}
            >
              <Text style={styles.linkText}>Full History</Text>
              <ArrowRight size={14} color="#10B981" />
            </Pressable>
          ) : null}
        </View>

        {recentDeductions.length === 0 ? (
          <View style={styles.emptySection}>
            <Text style={[styles.emptySectionTitle, { color: theme.text }]}>
              No expenses deducted yet
            </Text>
            <Text style={[styles.emptySectionSub, { color: theme.textMuted }]}>
              Tap &ldquo;Deduct&rdquo; whenever you spend to update your daily allowance.
            </Text>
            <Pressable
              onPress={() => openDeductExpense(null, primaryGoal.goal.id)}
              style={[styles.mutedBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.mutedBtnText, { color: theme.text }]}>
                Deduct First Expense
              </Text>
            </Pressable>
          </View>
        ) : (
          <View>
            {recentDeductions.map((exp, idx) => {
              const cat = db.categories.find((c) => c.id === exp.categoryId);
              const accent = resolveJewelColor(exp.categoryId, cat?.color, idx);
              return (
                <View
                  key={exp.id}
                  style={[
                    styles.itemRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                  ]}
                >
                  <View style={styles.itemLeft}>
                    <View
                      style={[
                        styles.catBadge,
                        { backgroundColor: `${accent}1A` },
                      ]}
                    >
                      <CategoryIcon name={cat?.icon ?? 'Layers'} size={16} color={accent} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: theme.text }]} numberOfLines={1}>
                        {exp.description || cat?.name || 'Expense'}
                      </Text>
                      <Text
                        style={[styles.itemMeta, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {cat?.name ?? 'Other'} · {formatReadableDate(exp.date)},{' '}
                        {formatTime12h(exp.time)} · {exp.paymentMethod}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemRight}>
                    <Text style={[styles.itemAmount, { color: theme.text }]}>
                      -{formatCurrency(exp.amount, currency)}
                    </Text>
                    <Pressable
                      onPress={() => openDeductExpense(exp, primaryGoal.goal.id)}
                      style={styles.iconAction}
                    >
                      <Edit3 size={15} color={theme.textMuted} />
                    </Pressable>
                    <Pressable
                      onPress={() => setConfirmDeleteExp(exp)}
                      style={styles.iconAction}
                    >
                      <Trash2 size={15} color={theme.textMuted} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={Boolean(confirmDeleteExp)}
        onClose={() => setConfirmDeleteExp(null)}
        onConfirm={() => confirmDeleteExp && deleteExpense(confirmDeleteExp.id)}
        title="Remove Deduction"
        description={`Remove "${confirmDeleteExp?.description || 'this expense'}" (${
          confirmDeleteExp ? formatCurrency(confirmDeleteExp.amount, currency) : ''
        })? That amount will be restored to your goal balance.`}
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
    fontSize: 13,
    marginTop: 2,
    lineHeight: 18,
  },
  newGoalBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  newGoalBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  switcherRow: {
    flexDirection: 'row',
    gap: 8,
  },
  switcherChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
  },
  switcherText: {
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
  heroMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroMetaText: {
    color: '#A1A1AA',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  heroLabel: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 10,
  },
  heroBalance: {
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
    marginTop: 2,
  },
  heroSub: {
    color: '#A1A1AA',
    fontSize: 12,
    marginTop: 4,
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
    alignItems: 'center',
    justifyContent: 'center',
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
  progressTrack: {
    height: 8,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
    marginTop: 16,
  },
  progressFill: {
    height: '100%',
    borderRadius: 99,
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
  sectionCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionHeader: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 1,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  linkText: {
    color: '#10B981',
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
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  emptyBtn: {
    minHeight: 46,
    paddingHorizontal: 20,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  emptyBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptySection: {
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptySectionTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptySectionSub: {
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
  catBadge: {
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
    marginRight: 2,
  },
  iconAction: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/HomeScreen.js)
 * ============================================================================
 * - `useRouter` (`expo-router`): Imperatively jumps to `/history` when the user taps `Full History`.
 * - `primaryGoal` (`hooks/useFinance.js`): Currently focused active goal with live `safeDailyAllowance` and `percentUsed`.
 * - Conditional Accent Tokens (`heroAccent`, `barColor`): Switches seamlessly between Emerald (<85%), Amber (85–100%), and Rose (>100%).
 * - `ConfirmDialog`: Guards expense deletion before calling `deleteExpense` and automatically restoring goal balance.
 * ============================================================================
 */
