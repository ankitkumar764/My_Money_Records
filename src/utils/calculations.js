/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/utils/calculations.js
 * Layer: Layer 3 — Pure Business Calculations (Zero UI dependencies)
 *
 * MOTO:
 * Compute all financial intelligence in pure functions: date-range goal
 * pacing (`safeDailyAllowance`), History ledger/chart aggregations, and
 * rolling multi-window (`1D / 3D / 7D / 30D`) discipline scores & habit briefs.
 * ============================================================================
 */

import {
  addDays,
  diffDaysInclusive,
  formatCurrency,
  getTodayDate,
  parseLocalDate,
} from './format';

// === 1. Goal Expense Matching & Live Pacing Engine ===
export function getExpensesForGoal(goal, expenses) {
  return expenses.filter((e) => {
    if (e.goalId) return e.goalId === goal.id;
    return e.date >= goal.startDate && e.date <= goal.endDate;
  });
}

export function calculateGoalProgress(goal, allExpenses, currency) {
  const today = getTodayDate();
  const matching = getExpensesForGoal(goal, allExpenses).sort((a, b) =>
    `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
  );

  const spent = matching.reduce((s, e) => s + Number(e.amount || 0), 0);
  const remaining = Number(goal.totalAmount || 0) - spent;
  const percentUsed = goal.totalAmount > 0 ? (spent / goal.totalAmount) * 100 : 0;

  const totalDays = Math.max(1, diffDaysInclusive(goal.startDate, goal.endDate));
  let status = 'active';
  let daysElapsed = 0;
  let daysRemaining = totalDays;

  if (today < goal.startDate) {
    status = 'upcoming';
    daysElapsed = 0;
    daysRemaining = totalDays;
  } else if (today > goal.endDate) {
    status = 'ended';
    daysElapsed = totalDays;
    daysRemaining = 0;
  } else {
    status = 'active';
    daysElapsed = Math.max(1, diffDaysInclusive(goal.startDate, today));
    daysRemaining = Math.max(1, diffDaysInclusive(today, goal.endDate));
  }

  const todaySpent = matching
    .filter((e) => e.date === today)
    .reduce((s, e) => s + Number(e.amount || 0), 0);

  const averageDailySpend = daysElapsed > 0 ? spent / daysElapsed : 0;
  const safeDailyAllowance =
    daysRemaining > 0 && remaining > 0 ? remaining / daysRemaining : 0;

  let paceMessage = '';
  if (status === 'upcoming') {
    paceMessage = `Starts in ${diffDaysInclusive(today, goal.startDate) - 1} days · ${formatCurrency(
      goal.totalAmount / totalDays,
      currency
    )}/day planned.`;
  } else if (status === 'ended') {
    paceMessage =
      remaining >= 0
        ? `Finished with ${formatCurrency(remaining, currency)} saved.`
        : `Ended ${formatCurrency(Math.abs(remaining), currency)} over goal.`;
  } else if (remaining <= 0) {
    paceMessage =
      remaining === 0
        ? 'Goal fully used. Any extra spend will exceed your target.'
        : `Over goal by ${formatCurrency(Math.abs(remaining), currency)}.`;
  } else {
    paceMessage = `You can spend ${formatCurrency(
      safeDailyAllowance,
      currency
    )}/day for the next ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'}.`;
  }

  return {
    goal,
    status,
    spent,
    remaining,
    percentUsed,
    totalDays,
    daysElapsed,
    daysRemaining,
    todaySpent,
    averageDailySpend,
    safeDailyAllowance,
    expenses: matching,
    paceMessage,
  };
}

// === 2. Goal / Custom Date-Range Report Aggregation (History Tab) ===
export function generateGoalOrRangeReport(db, startDate, endDate, goalId) {
  const filtered = db.expenses.filter((e) => {
    const inRange = e.date >= startDate && e.date <= endDate;
    if (!inRange) return false;
    if (goalId) return e.goalId === goalId || (!e.goalId && inRange);
    return true;
  });

  const totalSpent = filtered.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalDays = Math.max(1, diffDaysInclusive(startDate, endDate));
  const today = getTodayDate();
  const effectiveEnd = endDate > today ? today : endDate;
  const elapsedDays =
    effectiveEnd >= startDate ? Math.max(1, diffDaysInclusive(startDate, effectiveEnd)) : totalDays;

  const dayMap = new Map();
  const capped = Math.min(totalDays, 60);
  for (let i = 0; i < capped; i++) {
    dayMap.set(addDays(startDate, i), 0);
  }
  for (const e of filtered) {
    if (dayMap.has(e.date)) {
      dayMap.set(e.date, (dayMap.get(e.date) ?? 0) + Number(e.amount || 0));
    }
  }

  const dailySeries = Array.from(dayMap.entries()).map(([date, amount]) => ({
    date,
    label: parseLocalDate(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    amount,
  }));

  const noSpendDays = dailySeries.filter((d) => d.date <= today && d.amount === 0).length;

  const catMap = new Map();
  for (const e of filtered) {
    const prev = catMap.get(e.categoryId) ?? { amount: 0, count: 0 };
    catMap.set(e.categoryId, {
      amount: prev.amount + Number(e.amount || 0),
      count: prev.count + 1,
    });
  }

  const categoryTotals = Array.from(catMap.entries())
    .map(([categoryId, data]) => {
      const category = db.categories.find((c) => c.id === categoryId) ?? {
        id: categoryId,
        name: 'Other',
        icon: 'Layers',
        isCustom: false,
        color: '#64748B',
      };
      return {
        category,
        amount: data.amount,
        count: data.count,
        percent: totalSpent > 0 ? (data.amount / totalSpent) * 100 : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  return {
    totalSpent,
    transactionCount: filtered.length,
    averageDailySpend: totalSpent / elapsedDays,
    noSpendDays,
    dailySeries,
    categoryTotals,
  };
}

// === 3. Rolling Multi-Window Summary & Discipline Score (Summary Tab) ===
export function generateSummaryWindow(db, daysCount) {
  const today = getTodayDate();
  const endDate = today;
  const startDate = addDays(today, -(daysCount - 1));
  const prevEnd = addDays(startDate, -1);
  const prevStart = addDays(prevEnd, -(daysCount - 1));
  const currency = db.settings.currency;

  const currentExpenses = db.expenses.filter(
    (e) => e.date >= startDate && e.date <= endDate
  );
  const prevExpenses = db.expenses.filter(
    (e) => e.date >= prevStart && e.date <= prevEnd
  );

  const totalSpent = currentExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const prevTotalSpent = prevExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const deltaPercent =
    prevTotalSpent > 0 ? ((totalSpent - prevTotalSpent) / prevTotalSpent) * 100 : null;

  const dayMap = new Map();
  for (let i = 0; i < daysCount; i++) {
    dayMap.set(addDays(startDate, i), []);
  }
  for (const e of currentExpenses) {
    const list = dayMap.get(e.date);
    if (list) list.push(e);
  }

  const yesterday = addDays(today, -1);
  const dailySeries = Array.from(dayMap.entries()).map(([date, list]) => {
    const amount = list.reduce((s, e) => s + Number(e.amount || 0), 0);
    const parsed = parseLocalDate(date);
    const label = parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const readableLabel =
      date === today
        ? `Today · ${label}`
        : date === yesterday
        ? `Yesterday · ${label}`
        : parsed.toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          });

    let topCategory = null;
    if (list.length > 0) {
      const perCat = new Map();
      for (const e of list) {
        perCat.set(e.categoryId, (perCat.get(e.categoryId) ?? 0) + Number(e.amount || 0));
      }
      const bestCatId = Array.from(perCat.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
      topCategory = db.categories.find((c) => c.id === bestCatId)?.name ?? 'Other';
    }

    return {
      date,
      label,
      readableLabel,
      amount,
      count: list.length,
      topCategory,
    };
  });

  const activeSpendDays = dailySeries.filter((d) => d.amount > 0).length;
  const noSpendDays = daysCount - activeSpendDays;
  const peakDay =
    dailySeries.filter((d) => d.amount > 0).sort((a, b) => b.amount - a.amount)[0] ?? null;

  const catMap = new Map();
  for (const e of currentExpenses) {
    const prev = catMap.get(e.categoryId) ?? { amount: 0, count: 0 };
    catMap.set(e.categoryId, {
      amount: prev.amount + Number(e.amount || 0),
      count: prev.count + 1,
    });
  }
  const categoryTotals = Array.from(catMap.entries())
    .map(([categoryId, data]) => {
      const category = db.categories.find((c) => c.id === categoryId) ?? {
        id: categoryId,
        name: 'Other',
        icon: 'Layers',
        isCustom: false,
        color: '#64748B',
      };
      return {
        category,
        amount: data.amount,
        count: data.count,
        percent: totalSpent > 0 ? (data.amount / totalSpent) * 100 : 0,
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const pmMap = new Map();
  for (const e of currentExpenses) {
    const prev = pmMap.get(e.paymentMethod) ?? { amount: 0, count: 0 };
    pmMap.set(e.paymentMethod, {
      amount: prev.amount + Number(e.amount || 0),
      count: prev.count + 1,
    });
  }
  const paymentMethods = Array.from(pmMap.entries())
    .map(([method, data]) => ({
      method,
      amount: data.amount,
      count: data.count,
      percent: totalSpent > 0 ? (data.amount / totalSpent) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const slotDefs = [
    { slot: 'Morning', windowLabel: '5 AM – 12 PM', match: (h) => h >= 5 && h < 12 },
    { slot: 'Afternoon', windowLabel: '12 PM – 5 PM', match: (h) => h >= 12 && h < 17 },
    { slot: 'Evening', windowLabel: '5 PM – 9 PM', match: (h) => h >= 17 && h < 21 },
    { slot: 'Night', windowLabel: '9 PM – 5 AM', match: (h) => h >= 21 || h < 5 },
  ];
  const timeSlots = slotDefs.map((def) => {
    const matching = currentExpenses.filter((e) => {
      const hour = Number((e.time || '12:00').split(':')[0]);
      return def.match(Number.isFinite(hour) ? hour : 12);
    });
    const amount = matching.reduce((s, e) => s + Number(e.amount || 0), 0);
    return {
      slot: def.slot,
      windowLabel: def.windowLabel,
      amount,
      count: matching.length,
      percent: totalSpent > 0 ? (amount / totalSpent) * 100 : 0,
    };
  });

  const descMap = new Map();
  for (const e of currentExpenses) {
    const rawLabel =
      (e.description || '').trim() ||
      db.categories.find((c) => c.id === e.categoryId)?.name ||
      'Expense';
    const key = rawLabel.toLowerCase();
    const prev = descMap.get(key) ?? { label: rawLabel, amount: 0, count: 0 };
    descMap.set(key, {
      label: prev.label,
      amount: prev.amount + Number(e.amount || 0),
      count: prev.count + 1,
    });
  }
  const topDescriptions = Array.from(descMap.values())
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  const baselineStart = addDays(today, -29);
  const baselineExpenses = db.expenses.filter(
    (e) => e.date >= baselineStart && e.date <= today
  );
  const baselineDailyAvg =
    baselineExpenses.reduce((s, e) => s + Number(e.amount || 0), 0) / 30;

  const averageDailySpend = totalSpent / daysCount;
  const noSpendRatio = daysCount > 0 ? noSpendDays / daysCount : 0;

  let disciplineScore = 78;
  let verdictTone = 'emerald';
  let verdictHeadline = 'Clean slate — zero spending recorded in this window.';

  if (currentExpenses.length === 0) {
    disciplineScore = 100;
    verdictTone = 'emerald';
    verdictHeadline =
      daysCount === 1
        ? 'No spending logged today — 100% controlled so far.'
        : `Zero spend across ${daysCount} days — clean streak intact.`;
  } else {
    let score = 72 + Math.round(noSpendRatio * 20);
    if (deltaPercent !== null) {
      if (deltaPercent <= -10) score += 12;
      else if (deltaPercent >= 25) score -= 22;
      else if (deltaPercent >= 10) score -= 10;
    }
    if (baselineDailyAvg > 0 && averageDailySpend > baselineDailyAvg * 1.25) {
      score -= 10;
    }
    disciplineScore = Math.max(25, Math.min(98, score));

    const topCat = categoryTotals[0];
    if (deltaPercent !== null && deltaPercent >= 20) {
      verdictTone = 'rose';
      verdictHeadline = `Spending spiked ${Math.round(deltaPercent)}% above the prior ${
        daysCount === 1 ? 'day' : `${daysCount} days`
      }${topCat ? `, led by ${topCat.category.name}` : ''}.`;
    } else if (deltaPercent !== null && deltaPercent <= -10) {
      verdictTone = 'emerald';
      verdictHeadline = `Pace dropped ${Math.abs(Math.round(deltaPercent))}% vs prior ${
        daysCount === 1 ? 'day' : `${daysCount} days`
      } — solid discipline.`;
    } else if (topCat && topCat.percent >= 55) {
      verdictTone = 'amber';
      verdictHeadline = `${topCat.category.name} alone drives ${Math.round(
        topCat.percent
      )}% of your ${daysCount === 1 ? "today's" : `${daysCount}-day`} spend.`;
    } else {
      verdictTone = 'emerald';
      verdictHeadline = `Balanced spending across ${categoryTotals.length} ${
        categoryTotals.length === 1 ? 'category' : 'categories'
      } at ${formatCurrency(averageDailySpend, currency)}/day.`;
    }
  }

  const sortedWindowExpenses = [...currentExpenses].sort((a, b) =>
    `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`)
  );

  return {
    daysCount,
    startDate,
    endDate,
    totalSpent,
    prevTotalSpent,
    deltaPercent,
    transactionCount: currentExpenses.length,
    averageDailySpend,
    activeSpendDays,
    noSpendDays,
    peakDay,
    dailySeries,
    categoryTotals,
    paymentMethods,
    timeSlots,
    topDescriptions,
    windowExpenses: sortedWindowExpenses,
    baselineDailyAvg,
    disciplineScore,
    verdictHeadline,
    verdictTone,
  };
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (utils/calculations.js)
 * ============================================================================
 * - `new Map()` / `Array.from`: Aggregates daily spending, categories, and payment channels in O(n) single passes.
 * - `.reduce()` & `.sort()` with `localeCompare`: Computes totals and chronological descending order stably.
 * - Safe Daily Allowance (`remaining / daysRemaining`): Dynamically adjusts remaining daily budget as days pass.
 * - Rolling Baseline (`baselineDailyAvg`): Compares the selected timeframe (`1/3/7/30D`) against a 30-day average to compute `disciplineScore`.
 * ============================================================================
 */
