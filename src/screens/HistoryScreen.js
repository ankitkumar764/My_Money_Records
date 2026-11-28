/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/HistoryScreen.js
 * Layer: Layer 6 — Feature Screens (Ledger, Charts & Calendar)
 *
 * MOTO:
 * Provide full searchable expense history grouped by date, goal-filtered bar
 * and donut charts, a monthly clean-day calendar heatmap, and one-tap CSV
 * ledger export.
 * ============================================================================
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Search,
  Trash2,
} from 'lucide-react-native';
import { CategoryDonutChart, DailyBarChart } from '../components/charts/FinanceCharts';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { ConfirmDialog } from '../components/ui/Modal';
import { resolveJewelColor } from '../constants/theme';
import { useFinance } from '../hooks/useFinance';
import { generateGoalOrRangeReport } from '../utils/calculations';
import {
  addDays,
  formatCurrency,
  formatLocalDate,
  formatReadableDate,
  formatShortDate,
  formatTime12h,
  getTodayDate,
  parseLocalDate,
} from '../utils/format';

// === 1. History, Ledger & Monthly Heatmap Screen ===
export default function HistoryScreen() {
  const {
    db,
    theme,
    goalProgressList,
    primaryGoal,
    deleteExpense,
    exportTransactionsCsv,
    openDeductExpense,
  } = useFinance();

  const currency = db.settings.currency;
  const today = getTodayDate();

  const [view, setView] = useState('overview');
  const [filterGoalId, setFilterGoalId] = useState(primaryGoal?.goal.id ?? 'all');
  const [searchQuery, setSearchQuery] = useState('');
  const [calMonthCursor, setCalMonthCursor] = useState(today.slice(0, 7));
  const [selectedCalDay, setSelectedCalDay] = useState(today);
  const [confirmDeleteExp, setConfirmDeleteExp] = useState(null);

  // === 2. Active Goal Filter & Aggregated Range Report ===
  const selectedGoalProgress =
    filterGoalId !== 'all'
      ? goalProgressList.find((g) => g.goal.id === filterGoalId) ?? null
      : null;

  const reportStart = selectedGoalProgress
    ? selectedGoalProgress.goal.startDate
    : addDays(today, -14);
  const reportEnd = selectedGoalProgress ? selectedGoalProgress.goal.endDate : today;

  const report = useMemo(
    () =>
      generateGoalOrRangeReport(
        db,
        reportStart,
        reportEnd,
        filterGoalId === 'all' ? undefined : filterGoalId
      ),
    [db, reportStart, reportEnd, filterGoalId]
  );

  // === 3. Search Filtering & Date-Wise Grouping ===
  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return db.expenses
      .filter((e) => {
        if (filterGoalId !== 'all' && e.goalId !== filterGoalId) return false;
        if (q) {
          const catName =
            db.categories.find((c) => c.id === e.categoryId)?.name.toLowerCase() ?? '';
          return (
            (e.description || '').toLowerCase().includes(q) ||
            catName.includes(q) ||
            String(e.amount).includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
  }, [db.expenses, db.categories, filterGoalId, searchQuery]);

  const groupedExpensesByDate = useMemo(() => {
    const yesterday = addDays(today, -1);
    const groups = new Map();
    for (const exp of filteredExpenses) {
      const list = groups.get(exp.date);
      if (list) list.push(exp);
      else groups.set(exp.date, [exp]);
    }
    return Array.from(groups.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([date, items]) => {
        const dayTotal = items.reduce((s, e) => s + Number(e.amount || 0), 0);
        const parsed = parseLocalDate(date);
        const shortLabel = parsed.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
        const label =
          date === today
            ? `Today · ${formatReadableDate(date)}`
            : date === yesterday
            ? `Yesterday · ${formatReadableDate(date)}`
            : shortLabel;
        return { date, label, dayTotal, items };
      });
  }, [filteredExpenses, today]);

  // === 4. Calendar Month Heatmap Builder ===
  const calendarGrid = useMemo(() => {
    const [y, m] = calMonthCursor.split('-').map(Number);
    const firstDay = new Date(y, m - 1, 1);
    const daysInMonth = new Date(y, m, 0).getDate();
    const startWeekday = firstDay.getDay();
    const monthLabel = firstDay.toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    const cells = [];
    for (let i = 0; i < startWeekday; i++) cells.push({ date: null, spent: 0 });
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = formatLocalDate(new Date(y, m - 1, d));
      const spent = db.expenses
        .filter((e) => e.date === dateStr && (filterGoalId === 'all' || e.goalId === filterGoalId))
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      cells.push({ date: dateStr, dayNum: d, spent });
    }
    return { monthLabel, cells };
  }, [calMonthCursor, db.expenses, filterGoalId]);

  const shiftMonthCursor = (cursor, delta) => {
    const [y, m] = cursor.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  };

  const selectedDayExpenses = db.expenses.filter(
    (e) => e.date === selectedCalDay && (filterGoalId === 'all' || e.goalId === filterGoalId)
  );

  // === 5. Render Overview vs Monthly Calendar View ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.h1, { color: theme.text }]}>History &amp; Insights</Text>
          <Text style={[styles.subtitle, { color: theme.textMuted }]}>
            Review daily deductions, spending trends, and no-spend days.
          </Text>
        </View>
        <Pressable
          onPress={exportTransactionsCsv}
          style={[
            styles.exportBtn,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Download size={14} color={theme.text} />
          <Text style={[styles.exportBtnText, { color: theme.text }]}>CSV</Text>
        </Pressable>
      </View>

      {/* Segmented View Switch */}
      <View style={[styles.segmented, { backgroundColor: theme.surfaceMuted }]}>
        <Pressable
          onPress={() => setView('overview')}
          style={[styles.segmentBtn, view === 'overview' && { backgroundColor: theme.card }]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: view === 'overview' ? theme.text : theme.textMuted },
            ]}
          >
            Ledger &amp; Charts
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setView('calendar')}
          style={[styles.segmentBtn, view === 'calendar' && { backgroundColor: theme.card }]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: view === 'calendar' ? theme.text : theme.textMuted },
            ]}
          >
            Daily Calendar
          </Text>
        </Pressable>
      </View>

      {/* Goal Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View style={styles.filterRow}>
          <Pressable
            onPress={() => setFilterGoalId('all')}
            style={[
              styles.filterChip,
              {
                backgroundColor: filterGoalId === 'all' ? theme.primaryBtnBg : theme.card,
                borderColor: filterGoalId === 'all' ? theme.primaryBtnBg : theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.filterText,
                { color: filterGoalId === 'all' ? theme.primaryBtnText : theme.textMuted },
              ]}
            >
              All Goals &amp; Dates
            </Text>
          </Pressable>
          {goalProgressList.map((gp) => {
            const active = filterGoalId === gp.goal.id;
            return (
              <Pressable
                key={gp.goal.id}
                onPress={() => setFilterGoalId(gp.goal.id)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.primaryBtnBg : theme.card,
                    borderColor: active ? theme.primaryBtnBg : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? theme.primaryBtnText : theme.textMuted },
                  ]}
                >
                  {gp.goal.name} ({formatShortDate(gp.goal.startDate)}–
                  {formatShortDate(gp.goal.endDate)})
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {view === 'overview' ? (
        <View style={{ gap: 15 }}>
          {/* KPIs */}
          <View style={styles.kpiGrid}>
            <View
              style={[
                styles.kpiCard,
                { width: '100%', backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Total Deducted</Text>
              <Text style={[styles.kpiValue, { color: theme.text }]}>
                {formatCurrency(report.totalSpent, currency)}
              </Text>
            </View>
            <View
              style={[
                styles.kpiCard,
                { width: '48.3%', backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>Avg Daily Spend</Text>
              <Text style={[styles.kpiValueSmall, { color: theme.text }]}>
                {formatCurrency(report.averageDailySpend, currency)}
              </Text>
            </View>
            <View
              style={[
                styles.kpiCard,
                { width: '48.3%', backgroundColor: theme.card, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.kpiLabel, { color: theme.textMuted }]}>No-Spend Days</Text>
              <Text style={[styles.kpiValueSmall, { color: '#10B981' }]}>
                {report.noSpendDays}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.border, padding: 18 },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 10 }]}>
              Daily Spending
            </Text>
            <DailyBarChart
              data={report.dailySeries}
              currency={currency}
              dailyLimit={
                selectedGoalProgress
                  ? selectedGoalProgress.goal.totalAmount / selectedGoalProgress.totalDays
                  : null
              }
            />
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.border, padding: 18 },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text, marginBottom: 14 }]}>
              By Category
            </Text>
            <CategoryDonutChart
              items={report.categoryTotals.map((c, idx) => ({
                name: c.category.name,
                amount: c.amount,
                color: resolveJewelColor(c.category.id, c.category.color, idx),
                percent: c.percent,
              }))}
              total={report.totalSpent}
              currency={currency}
            />
          </View>

          {/* Date-Wise Grouped Deductions */}
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <View style={[styles.ledgerHeader, { borderBottomColor: theme.border }]}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                All Deductions ({filteredExpenses.length})
              </Text>
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
                ]}
              >
                <Search size={15} color={theme.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search expenses..."
                  placeholderTextColor={theme.textMuted}
                  style={[styles.searchInput, { color: theme.text }]}
                />
              </View>
            </View>

            {groupedExpensesByDate.length === 0 ? (
              <View style={styles.emptyBlock}>
                <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                  No deductions match your search.
                </Text>
              </View>
            ) : (
              <View>
                {groupedExpensesByDate.map((group) => (
                  <View key={group.date}>
                    <View
                      style={[
                        styles.dateSeparator,
                        {
                          backgroundColor: theme.surfaceSubtle,
                          borderTopColor: theme.border,
                          borderBottomColor: theme.border,
                        },
                      ]}
                    >
                      <View style={styles.sepLeft}>
                        <Text style={[styles.sepTitle, { color: theme.text }]} numberOfLines={1}>
                          {group.label}
                        </Text>
                        <Text style={[styles.sepCount, { color: theme.textMuted }]}>
                          · {group.items.length}{' '}
                          {group.items.length === 1 ? 'entry' : 'entries'}
                        </Text>
                      </View>
                      <Text style={[styles.sepTotal, { color: theme.text }]}>
                        -{formatCurrency(group.dayTotal, currency)}
                      </Text>
                    </View>

                    {group.items.map((exp, idx) => {
                      const cat = db.categories.find((c) => c.id === exp.categoryId);
                      const goal = db.goals.find((g) => g.id === exp.goalId);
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
                              <CategoryIcon
                                name={cat?.icon ?? 'Layers'}
                                size={15}
                                color={accent}
                              />
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[styles.itemTitle, { color: theme.text }]}
                                numberOfLines={1}
                              >
                                {exp.description || cat?.name || 'Expense'}
                              </Text>
                              <Text
                                style={[styles.itemMeta, { color: theme.textMuted }]}
                                numberOfLines={1}
                              >
                                {cat?.name} · {formatTime12h(exp.time)} · {exp.paymentMethod}
                                {goal ? ` · ${goal.name}` : ''}
                              </Text>
                            </View>
                          </View>

                          <View style={styles.itemRight}>
                            <Text style={[styles.itemAmount, { color: theme.text }]}>
                              -{formatCurrency(exp.amount, currency)}
                            </Text>
                            <Pressable
                              onPress={() => openDeductExpense(exp, exp.goalId ?? null)}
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
                ))}
              </View>
            )}
          </View>
        </View>
      ) : (
        <View style={{ gap: 15 }}>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.border, padding: 16, gap: 12 },
            ]}
          >
            <View style={styles.calHeader}>
              <View style={styles.calTitleRow}>
                <CalendarDays size={16} color="#10B981" />
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {calendarGrid.monthLabel}
                </Text>
              </View>
              <View style={styles.calNav}>
                <Pressable
                  onPress={() => setCalMonthCursor((c) => shiftMonthCursor(c, -1))}
                  style={[styles.calNavBtn, { backgroundColor: theme.surfaceMuted }]}
                >
                  <ChevronLeft size={16} color={theme.text} />
                </Pressable>
                <Pressable
                  onPress={() => setCalMonthCursor((c) => shiftMonthCursor(c, 1))}
                  style={[styles.calNavBtn, { backgroundColor: theme.surfaceMuted }]}
                >
                  <ChevronRight size={16} color={theme.text} />
                </Pressable>
              </View>
            </View>

            <View style={styles.weekRow}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <Text key={d} style={[styles.weekLabel, { color: theme.textMuted }]}>
                  {d}
                </Text>
              ))}
            </View>

            <View style={styles.calGrid}>
              {calendarGrid.cells.map((cell, idx) => {
                if (!cell.date) {
                  return <View key={`e_${idx}`} style={styles.calCellEmpty} />;
                }
                const isSelected = cell.date === selectedCalDay;
                const isFuture = cell.date > today;
                const isNoSpend = !isFuture && cell.spent === 0;
                return (
                  <Pressable
                    key={cell.date}
                    onPress={() => setSelectedCalDay(cell.date)}
                    style={[
                      styles.calCell,
                      {
                        borderColor: isSelected ? theme.text : theme.border,
                        borderWidth: isSelected ? 2 : 1,
                        backgroundColor: isNoSpend
                          ? 'rgba(22, 163, 74, 0.12)'
                          : theme.surfaceSubtle,
                      },
                    ]}
                  >
                    <Text style={[styles.calDayNum, { color: theme.text }]}>{cell.dayNum}</Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.calDayAmt,
                        { color: isNoSpend ? '#10B981' : theme.textMuted },
                      ]}
                    >
                      {isFuture
                        ? '—'
                        : isNoSpend
                        ? 'Clean'
                        : formatCurrency(cell.spent, currency, { compact: true })}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View
            style={[
              styles.sectionCard,
              { backgroundColor: theme.card, borderColor: theme.border, padding: 16, gap: 10 },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {formatReadableDate(selectedCalDay)}
            </Text>
            {selectedDayExpenses.length === 0 ? (
              <View style={styles.cleanBanner}>
                <Text style={styles.cleanBannerText}>
                  {selectedCalDay <= today ? 'No expenses on this day.' : 'Upcoming date.'}
                </Text>
              </View>
            ) : (
              <View>
                {selectedDayExpenses.map((e, idx) => {
                  const cat = db.categories.find((c) => c.id === e.categoryId);
                  return (
                    <View
                      key={e.id}
                      style={[
                        styles.calDayRow,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemTitle, { color: theme.text }]}>
                          {e.description || cat?.name}
                        </Text>
                        <Text style={[styles.itemMeta, { color: theme.textMuted }]}>
                          {cat?.name}
                        </Text>
                      </View>
                      <Text style={[styles.itemAmount, { color: theme.text }]}>
                        {formatCurrency(e.amount, currency)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        </View>
      )}

      <ConfirmDialog
        visible={Boolean(confirmDeleteExp)}
        onClose={() => setConfirmDeleteExp(null)}
        onConfirm={() => confirmDeleteExp && deleteExpense(confirmDeleteExp.id)}
        title="Remove Deduction"
        description="Remove this expense? Your goal remaining balance will update automatically."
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
  exportBtn: {
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  exportBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 11,
    borderWidth: 1,
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
  },
  kpiLabel: {
    fontSize: 12,
  },
  kpiValue: {
    fontSize: 24,
    fontWeight: '800',
    marginTop: 4,
  },
  kpiValueSmall: {
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  sectionCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  ledgerHeader: {
    padding: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  searchBox: {
    minHeight: 40,
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  emptyBlock: {
    padding: 28,
    alignItems: 'center',
  },
  emptySub: {
    fontSize: 12,
  },
  dateSeparator: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sepLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  sepTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  sepCount: {
    fontSize: 11,
  },
  sepTotal: {
    fontSize: 12,
    fontWeight: '800',
  },
  itemRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  itemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  catBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  itemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  itemRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  itemAmount: {
    fontSize: 13,
    fontWeight: '800',
  },
  iconAction: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  calNav: {
    flexDirection: 'row',
    gap: 6,
  },
  calNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekLabel: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
  },
  calGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calCellEmpty: {
    width: '14.28%',
    height: 50,
  },
  calCell: {
    width: '14.28%',
    height: 50,
    borderRadius: 10,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calDayNum: {
    fontSize: 11,
    fontWeight: '700',
  },
  calDayAmt: {
    fontSize: 9,
    fontWeight: '600',
  },
  cleanBanner: {
    backgroundColor: 'rgba(22, 163, 74, 0.12)',
    padding: 12,
    borderRadius: 12,
  },
  cleanBannerText: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
  },
  calDayRow: {
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/HistoryScreen.js)
 * ============================================================================
 * - Segmented View (`overview` vs `calendar`): Toggles between chart/ledger view and the 7-column monthly heatmap.
 * - `groupedExpensesByDate`: Buckets matching transactions by `YYYY-MM-DD` date headers using `new Map()`.
 * - `generateGoalOrRangeReport`: Aggregates daily bar data, no-spend day streak counts, and category shares.
 * - `exportTransactionsCsv`: Triggers native CSV serialization and OS share sheet from the History header.
 * ============================================================================
 */
