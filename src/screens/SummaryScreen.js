/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/SummaryScreen.js
 * Layer: Layer 6 — Feature Screens (Habit Analytics)
 *
 * MOTO:
 * Surface actionable spending momentum across 4 rolling timeframes (`1D`, `3D`,
 * `7D`, `30D`), combining a circular Discipline Score Ring, habit brief,
 * category donut, payment splits, and time-of-day trigger heatmap.
 * ============================================================================
 */

import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  CreditCard,
  Flame,
  ShieldCheck,
  TrendingDown,
} from 'lucide-react-native';
import {
  CategoryDonutChart,
  ControlScoreRing,
  DailyBarChart,
} from '../components/charts/FinanceCharts';
import { CategoryIcon } from '../components/ui/CategoryIcon';
import { PM_COLORS, resolveJewelColor } from '../constants/theme';
import { useFinance } from '../hooks/useFinance';
import { generateSummaryWindow } from '../utils/calculations';
import { formatCurrency, formatTime12h } from '../utils/format';

// === 1. Supported Rolling Summary Windows ===
const WINDOWS = [
  { days: 1, title: 'Today', tag: '1D' },
  { days: 3, title: '3 Days', tag: '3D' },
  { days: 7, title: '1 Week', tag: '7D' },
  { days: 30, title: '1 Month', tag: '30D' },
];

// === 2. Summary & Habits Analytics Screen ===
export default function SummaryScreen() {
  const { db, theme } = useFinance();
  const currency = db.settings.currency;
  const [selectedWindow, setSelectedWindow] = useState(7);

  // Precompute all 4 windows once per db snapshot for instant tab switching
  const report1d = useMemo(() => generateSummaryWindow(db, 1), [db]);
  const report3d = useMemo(() => generateSummaryWindow(db, 3), [db]);
  const report7d = useMemo(() => generateSummaryWindow(db, 7), [db]);
  const report30d = useMemo(() => generateSummaryWindow(db, 30), [db]);

  const reportsByDays = useMemo(
    () => ({
      1: report1d,
      3: report3d,
      7: report7d,
      30: report30d,
    }),
    [report1d, report3d, report7d, report30d]
  );

  const active = reportsByDays[selectedWindow] ?? report7d;

  const coloredCategories = useMemo(
    () =>
      active.categoryTotals.map((c, idx) => ({
        ...c,
        accent: resolveJewelColor(c.category.id, c.category.color, idx),
      })),
    [active]
  );

  // === 3. Derived Top Triggers & Tone Tokens ===
  const topCat = coloredCategories[0] ?? null;
  const topMethod = active.paymentMethods[0] ?? null;
  const topSlot = useMemo(() => {
    const sorted = [...active.timeSlots].sort((a, b) => b.amount - a.amount);
    return sorted[0] && sorted[0].amount > 0 ? sorted[0] : null;
  }, [active]);

  const toneAccent =
    active.verdictTone === 'emerald'
      ? '#10B981'
      : active.verdictTone === 'amber'
      ? '#F59E0B'
      : '#F43F5E';

  const toneLabel =
    active.verdictTone === 'emerald'
      ? 'Healthy Pace'
      : active.verdictTone === 'amber'
      ? 'Concentrated Spend'
      : 'Elevated Pace';

  const baselineDiffPct =
    active.baselineDailyAvg > 0
      ? Math.round(
          ((active.averageDailySpend - active.baselineDailyAvg) / active.baselineDailyAvg) * 100
        )
      : null;

  // === 4. Render 4 Timeframe Cards, Habit Brief & Visualizations ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
    >
      <View>
        <Text style={[styles.h1, { color: theme.text }]}>Summary &amp; Habits</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Track spending momentum, top habits, and category flow across 4 timeframes.
        </Text>
      </View>

      {/* 4 Differentiator Cards */}
      <View style={styles.winGrid}>
        {WINDOWS.map((win) => {
          const rep = reportsByDays[win.days];
          const isSelected = selectedWindow === win.days;
          const deltaRounded =
            rep.deltaPercent !== null ? Math.round(rep.deltaPercent) : null;

          return (
            <Pressable
              key={win.days}
              onPress={() => setSelectedWindow(win.days)}
              style={[
                styles.winCard,
                {
                  backgroundColor: isSelected ? theme.obsidian : theme.card,
                  borderColor: isSelected ? 'rgba(255,255,255,0.16)' : theme.border,
                },
              ]}
            >
              {isSelected ? <View style={styles.winAccentTop} /> : null}
              <View style={styles.winTopRow}>
                <Text
                  style={[
                    styles.winTitle,
                    { color: isSelected ? '#FFFFFF' : theme.text },
                  ]}
                >
                  {win.title}
                </Text>
                <View
                  style={[
                    styles.winTagBadge,
                    {
                      backgroundColor: isSelected
                        ? 'rgba(255,255,255,0.12)'
                        : theme.surfaceMuted,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.winTagText,
                      { color: isSelected ? '#34D399' : theme.textMuted },
                    ]}
                  >
                    {win.tag}
                  </Text>
                </View>
              </View>

              <Text
                style={[
                  styles.winAmt,
                  { color: isSelected ? '#FFFFFF' : theme.text },
                ]}
              >
                {formatCurrency(rep.totalSpent, currency)}
              </Text>

              <View style={styles.winFoot}>
                <Text
                  style={[
                    styles.winSub,
                    { color: isSelected ? '#A1A1AA' : theme.textMuted },
                  ]}
                >
                  {win.days === 1
                    ? `${rep.transactionCount} ${rep.transactionCount === 1 ? 'spend' : 'spends'}`
                    : `${formatCurrency(rep.averageDailySpend, currency)}/day`}
                </Text>
                {deltaRounded !== null && deltaRounded !== 0 ? (
                  <View style={styles.deltaRow}>
                    {deltaRounded > 0 ? (
                      <ArrowUpRight size={12} color={isSelected ? '#FDA4AF' : '#E11D48'} />
                    ) : (
                      <ArrowDownRight size={12} color={isSelected ? '#34D399' : '#10B981'} />
                    )}
                    <Text
                      style={[
                        styles.deltaText,
                        {
                          color:
                            deltaRounded > 0
                              ? isSelected
                                ? '#FDA4AF'
                                : '#E11D48'
                              : isSelected
                              ? '#34D399'
                              : '#10B981',
                        },
                      ]}
                    >
                      {Math.abs(deltaRounded)}%
                    </Text>
                  </View>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Hero Habit Brief */}
      <View style={[styles.obsidianCard, { backgroundColor: theme.obsidian }]}>
        <View style={[styles.topStrip, { backgroundColor: toneAccent }]} />

        <View style={styles.briefBadgeRow}>
          {active.verdictTone === 'emerald' ? (
            <ShieldCheck size={15} color="#34D399" />
          ) : active.verdictTone === 'amber' ? (
            <Flame size={15} color="#FBBF24" />
          ) : (
            <TrendingDown size={15} color="#FB7185" />
          )}
          <Text style={[styles.toneLabel, { color: toneAccent }]}>{toneLabel}</Text>
          <Text style={styles.dotSep}>·</Text>
          <Text style={styles.briefTag}>
            {WINDOWS.find((w) => w.days === selectedWindow)?.title} Brief
          </Text>
        </View>

        <Text style={styles.briefHeadline}>{active.verdictHeadline}</Text>

        <Text style={styles.briefSub}>
          {active.baselineDailyAvg > 0 && baselineDiffPct !== null
            ? `${Math.abs(baselineDiffPct)}% ${
                baselineDiffPct > 0 ? 'above' : 'below'
              } your 30-day average of ${formatCurrency(active.baselineDailyAvg, currency)}/day`
            : `${active.transactionCount} ${
                active.transactionCount === 1 ? 'transaction' : 'transactions'
              } recorded in this window`}
        </Text>

        {/* Control Score Ring Box */}
        <View style={styles.scoreCard}>
          <ControlScoreRing score={active.disciplineScore} accent={toneAccent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.scoreTitle}>Control Score</Text>
            <Text style={styles.scoreSub}>
              {active.noSpendDays}/{active.daysCount} no-spend{' '}
              {active.daysCount === 1 ? 'day' : 'days'}
            </Text>
          </View>
        </View>

        {/* 3 Sharp Habit Signals */}
        <View style={styles.signalsStack}>
          <View style={styles.signalBox}>
            <Text style={styles.signalLabel}>Biggest Category</Text>
            <View style={styles.signalValRow}>
              {topCat ? (
                <View style={[styles.signalDot, { backgroundColor: topCat.accent }]} />
              ) : null}
              <Text style={styles.signalVal}>{topCat ? topCat.category.name : 'None'}</Text>
            </View>
            <Text style={styles.signalMeta}>
              {topCat
                ? `${formatCurrency(topCat.amount, currency)} (${Math.round(topCat.percent)}%)`
                : 'No spending yet'}
            </Text>
          </View>

          <View style={styles.signalBox}>
            <Text style={styles.signalLabel}>Usual Trigger</Text>
            <Text style={styles.signalVal}>
              {topMethod ? topMethod.method : '—'}
              {topSlot ? ` · ${topSlot.slot}` : ''}
            </Text>
            <Text style={styles.signalMeta}>
              {topMethod
                ? `${Math.round(topMethod.percent)}% of spends${
                    topSlot ? ` (${topSlot.windowLabel})` : ''
                  }`
                : 'No payment pattern'}
            </Text>
          </View>

          <View style={styles.signalBox}>
            <Text style={styles.signalLabel}>
              {selectedWindow === 1 ? 'Top Item Today' : 'Peak Spend Day'}
            </Text>
            <Text style={[styles.signalVal, { color: '#34D399' }]}>
              {selectedWindow === 1
                ? active.topDescriptions[0]?.label ?? 'Clean Day'
                : active.peakDay?.readableLabel ?? 'None'}
            </Text>
            <Text style={styles.signalMeta}>
              {selectedWindow === 1
                ? active.topDescriptions[0]
                  ? formatCurrency(active.topDescriptions[0].amount, currency)
                  : 'Zero expenses logged'
                : active.peakDay
                ? `${formatCurrency(active.peakDay.amount, currency)} (${active.peakDay.count} ${
                    active.peakDay.count === 1 ? 'item' : 'items'
                  })`
                : 'No peak recorded'}
            </Text>
          </View>
        </View>
      </View>

      {/* Where Money Went */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>Where Money Went</Text>
            <Text style={[styles.cardSub, { color: theme.textMuted }]}>
              Category share &amp; payment channel split
            </Text>
          </View>
          <Text style={[styles.cardTotal, { color: theme.text }]}>
            {formatCurrency(active.totalSpent, currency)}
          </Text>
        </View>

        {coloredCategories.length === 0 ? (
          <View style={styles.emptyBlock}>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              No spending in this timeframe
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Deductions you log will appear here automatically.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            <CategoryDonutChart
              items={coloredCategories.map((c) => ({
                name: c.category.name,
                amount: c.amount,
                color: c.accent,
                percent: c.percent,
              }))}
              total={active.totalSpent}
              currency={currency}
            />

            <View style={[styles.catList, { borderTopColor: theme.border }]}>
              {coloredCategories.map((cat) => (
                <View key={cat.category.id} style={styles.catRowWrap}>
                  <View style={styles.catRowTop}>
                    <View style={styles.catRowLeft}>
                      <View
                        style={[
                          styles.catIconBox,
                          { backgroundColor: `${cat.accent}1A` },
                        ]}
                      >
                        <CategoryIcon name={cat.category.icon} size={14} color={cat.accent} />
                      </View>
                      <Text style={[styles.catName, { color: theme.text }]}>
                        {cat.category.name}
                      </Text>
                      <Text style={[styles.catCount, { color: theme.textMuted }]}>
                        · {cat.count}x
                      </Text>
                    </View>
                    <Text style={[styles.catAmt, { color: theme.text }]}>
                      {formatCurrency(cat.amount, currency)}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, { backgroundColor: theme.surfaceMuted }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          width: `${Math.min(100, Math.round(cat.percent))}%`,
                          backgroundColor: cat.accent,
                        },
                      ]}
                    />
                  </View>
                </View>
              ))}
            </View>

            {active.paymentMethods.length > 0 ? (
              <View style={[styles.pmWrap, { borderTopColor: theme.border }]}>
                <View style={styles.pmHeader}>
                  <CreditCard size={14} color="#10B981" />
                  <Text style={[styles.pmTitle, { color: theme.text }]}>How You Paid</Text>
                </View>
                <View style={styles.pmLegend}>
                  {active.paymentMethods.map((pm) => (
                    <View key={pm.method} style={styles.pmLegendItem}>
                      <View
                        style={[
                          styles.pmDot,
                          { backgroundColor: PM_COLORS[pm.method] ?? '#64748B' },
                        ]}
                      />
                      <Text style={[styles.pmLegendText, { color: theme.textMuted }]}>
                        {pm.method} {Math.round(pm.percent)}%
                      </Text>
                    </View>
                  ))}
                </View>
                <View style={[styles.pmBarTrack, { backgroundColor: theme.surfaceMuted }]}>
                  {active.paymentMethods.map((pm) => (
                    <View
                      key={pm.method}
                      style={{
                        width: `${pm.percent}%`,
                        height: '100%',
                        backgroundColor: PM_COLORS[pm.method] ?? '#64748B',
                      }}
                    />
                  ))}
                </View>
              </View>
            ) : null}
          </View>
        )}
      </View>

      {/* Daily Spending Pattern OR Today's Pace */}
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: theme.card, borderColor: theme.border },
        ]}
      >
        <View style={styles.patternHeader}>
          {selectedWindow === 1 ? (
            <Clock size={16} color="#10B981" />
          ) : (
            <Activity size={16} color="#10B981" />
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {selectedWindow === 1 ? "Today's Pace & Items" : 'Daily Spending Pattern'}
            </Text>
            <Text style={[styles.cardSub, { color: theme.textMuted }]}>
              {selectedWindow === 1
                ? 'Actual today entries vs your 30-day average'
                : 'Emerald = controlled days · Rose = above average'}
            </Text>
          </View>
        </View>

        {selectedWindow === 1 ? (
          <View style={{ gap: 14 }}>
            <View
              style={[
                styles.todayBarCard,
                { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
              ]}
            >
              <View style={styles.todayBarRow}>
                <Text style={[styles.todayBarLabel, { color: theme.text }]}>
                  Today vs 30-Day Daily Avg
                </Text>
                <Text style={[styles.todayBarRatio, { color: theme.textMuted }]}>
                  {formatCurrency(active.totalSpent, currency)} /{' '}
                  {formatCurrency(active.baselineDailyAvg, currency)}
                </Text>
              </View>
              <View style={[styles.barTrack, { backgroundColor: theme.border }]}>
                <View
                  style={[
                    styles.barFill,
                    {
                      width: `${
                        active.baselineDailyAvg > 0
                          ? Math.min(
                              100,
                              Math.round((active.totalSpent / active.baselineDailyAvg) * 100)
                            )
                          : active.totalSpent > 0
                          ? 100
                          : 0
                      }%`,
                      backgroundColor:
                        active.baselineDailyAvg > 0 &&
                        active.totalSpent > active.baselineDailyAvg
                          ? '#F43F5E'
                          : '#10B981',
                    },
                  ]}
                />
              </View>
            </View>

            {active.windowExpenses.length === 0 ? (
              <View style={styles.emptyBlock}>
                <Text style={[styles.emptyTitle, { color: '#10B981' }]}>No spending today</Text>
                <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                  Your daily balance is untouched so far.
                </Text>
              </View>
            ) : (
              <View>
                {active.windowExpenses.map((exp, idx) => {
                  const cat = db.categories.find((c) => c.id === exp.categoryId);
                  const accent = resolveJewelColor(exp.categoryId, cat?.color, idx);
                  return (
                    <View
                      key={exp.id}
                      style={[
                        styles.todayItemRow,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      ]}
                    >
                      <View style={styles.catRowLeft}>
                        <View
                          style={[
                            styles.catIconBox,
                            { backgroundColor: `${accent}1A` },
                          ]}
                        >
                          <CategoryIcon name={cat?.icon ?? 'Layers'} size={15} color={accent} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.todayItemTitle, { color: theme.text }]}>
                            {exp.description || cat?.name || 'Expense'}
                          </Text>
                          <Text style={[styles.todayItemMeta, { color: theme.textMuted }]}>
                            {cat?.name} · {formatTime12h(exp.time)} · {exp.paymentMethod}
                          </Text>
                        </View>
                      </View>
                      <Text style={[styles.todayItemAmt, { color: theme.text }]}>
                        -{formatCurrency(exp.amount, currency)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        ) : (
          <View style={{ gap: 16 }}>
            <DailyBarChart
              data={active.dailySeries.map((d) => ({
                date: d.date,
                label: d.label,
                amount: d.amount,
              }))}
              currency={currency}
              dailyLimit={active.averageDailySpend > 0 ? active.averageDailySpend : null}
              maxBars={selectedWindow}
            />

            <View style={[styles.timeWrap, { borderTopColor: theme.border }]}>
              <View style={styles.timeHeader}>
                <View style={styles.pmHeader}>
                  <Clock size={14} color="#3B82F6" />
                  <Text style={[styles.pmTitle, { color: theme.text }]}>When You Spend Most</Text>
                </View>
                {topSlot ? (
                  <Text style={[styles.timePeak, { color: theme.textMuted }]}>
                    Peak: {topSlot.slot} ({Math.round(topSlot.percent)}%)
                  </Text>
                ) : null}
              </View>

              <View style={styles.slotsGrid}>
                {active.timeSlots.map((ts) => {
                  const isPeak = topSlot?.slot === ts.slot && ts.amount > 0;
                  return (
                    <View
                      key={ts.slot}
                      style={[
                        styles.slotBox,
                        {
                          backgroundColor: isPeak
                            ? 'rgba(59, 130, 246, 0.12)'
                            : theme.surfaceSubtle,
                          borderColor: isPeak
                            ? 'rgba(59, 130, 246, 0.35)'
                            : theme.border,
                        },
                      ]}
                    >
                      <Text style={[styles.slotLabel, { color: theme.text }]}>{ts.slot}</Text>
                      <Text style={[styles.slotPct, { color: theme.text }]}>
                        {Math.round(ts.percent)}%
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          </View>
        )}
      </View>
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
  winGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  winCard: {
    width: '48.3%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    overflow: 'hidden',
    position: 'relative',
  },
  winAccentTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: '#10B981',
  },
  winTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  winTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  winTagBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  winTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  winAmt: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 10,
  },
  winFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    gap: 4,
  },
  winSub: {
    fontSize: 11,
  },
  deltaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  deltaText: {
    fontSize: 11,
    fontWeight: '700',
  },
  obsidianCard: {
    borderRadius: 24,
    padding: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    position: 'relative',
    gap: 12,
  },
  topStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  briefBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  toneLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  dotSep: {
    color: '#71717A',
    fontSize: 12,
  },
  briefTag: {
    color: '#A1A1AA',
    fontSize: 12,
  },
  briefHeadline: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 26,
  },
  briefSub: {
    color: '#A1A1AA',
    fontSize: 12,
  },
  scoreCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
    borderRadius: 16,
    padding: 12,
  },
  scoreTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  scoreSub: {
    color: '#A1A1AA',
    fontSize: 11,
    marginTop: 2,
  },
  signalsStack: {
    gap: 8,
  },
  signalBox: {
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  signalLabel: {
    color: '#A1A1AA',
    fontSize: 11,
  },
  signalValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 3,
  },
  signalDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  signalVal: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  signalMeta: {
    color: '#D4D4D8',
    fontSize: 12,
    marginTop: 2,
  },
  sectionCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  cardSub: {
    fontSize: 12,
    marginTop: 1,
  },
  cardTotal: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptyBlock: {
    paddingVertical: 24,
    alignItems: 'center',
    gap: 4,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 12,
    textAlign: 'center',
  },
  catList: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 12,
  },
  catRowWrap: {
    gap: 6,
  },
  catRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  catRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  catIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontSize: 13,
    fontWeight: '700',
  },
  catCount: {
    fontSize: 12,
  },
  catAmt: {
    fontSize: 13,
    fontWeight: '700',
  },
  barTrack: {
    height: 6,
    borderRadius: 99,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 99,
  },
  pmWrap: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 8,
  },
  pmHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pmTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  pmLegend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pmLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pmDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  pmLegendText: {
    fontSize: 11,
  },
  pmBarTrack: {
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
    flexDirection: 'row',
  },
  patternHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBarCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  todayBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  todayBarLabel: {
    fontSize: 12,
    fontWeight: '700',
  },
  todayBarRatio: {
    fontSize: 12,
    fontWeight: '600',
  },
  todayItemRow: {
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  todayItemTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  todayItemMeta: {
    fontSize: 11,
    marginTop: 2,
  },
  todayItemAmt: {
    fontSize: 13,
    fontWeight: '800',
  },
  timeWrap: {
    paddingTop: 14,
    borderTopWidth: 1,
    gap: 10,
  },
  timeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timePeak: {
    fontSize: 11,
  },
  slotsGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  slotBox: {
    flex: 1,
    borderRadius: 11,
    borderWidth: 1,
    paddingVertical: 9,
    alignItems: 'center',
  },
  slotLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  slotPct: {
    fontSize: 13,
    fontWeight: '800',
    marginTop: 2,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/SummaryScreen.js)
 * ============================================================================
 * - Multi-Window Analytics (`1D | 3D | 7D | 30D`): Memoizes 4 rolling windows via `generateSummaryWindow` for zero-lag switching.
 * - `<ControlScoreRing />` & `<CategoryDonutChart />`: Visualizes discipline score (25–100) and jewel-toned category shares.
 * - Time-of-Day Heatmap (`timeSlots`): Identifies peak spending hours across Morning, Afternoon, Evening, and Night windows.
 * ============================================================================
 */
