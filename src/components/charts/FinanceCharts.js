/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/charts/FinanceCharts.js
 * Layer: Layer 5 — Data Visualization Components
 *
 * MOTO:
 * Render pure native SVG & Flexbox charts (`ControlScoreRing`, interactive
 * `DailyBarChart`, and `CategoryDonutChart`) for Summary and History screens
 * without heavy external chart runtime dependencies.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { useFinance } from '../../hooks/useFinance';
import { formatCurrency } from '../../utils/format';

// === 1. SVG Polar Arc Geometry Helpers ===
// Simple Samajh: Gol chart (Ring/Donut) me degree angle (0°–360°) ko SVG ki X/Y coordinates aur curved line (`d` path) me badalta hai.
function polarToCartesian(cx, cy, r, angleDegFromTop) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, startAngle);
  const end = polarToCartesian(cx, cy, r, endAngle);
  const sweep = endAngle - startAngle;
  const largeArcFlag = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(3)} ${start.y.toFixed(3)} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x.toFixed(3)} ${end.y.toFixed(3)}`;
}

// === 2. Discipline Control Score Ring ===
// Simple Samajh: Peeche ek halka background `<Circle>` aur upar score ke percentage jitna colored `<Path>` draw karta hai; beech me text overlay hota hai.
export function ControlScoreRing({ score, accent }) {
  const size = 72;
  const stroke = 6;
  const center = size / 2;
  const radius = (size - stroke) / 2;
  const clamped = Math.max(0, Math.min(100, Number(score) || 0));
  const sweepAngle = (clamped / 100) * 360;

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth={stroke}
        />
        {clamped >= 99.9 ? (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={accent}
            strokeWidth={stroke}
          />
        ) : clamped > 0.1 ? (
          <Path
            d={describeArc(center, center, radius, 0, Math.min(359.9, sweepAngle))}
            fill="none"
            stroke={accent}
            strokeWidth={stroke}
            strokeLinecap="round"
          />
        ) : null}
      </Svg>
      <View
        pointerEvents="none"
        style={[styles.ringOverlay, { width: size, height: size }]}
      >
        <Text style={styles.ringScoreText}>{score}</Text>
      </View>
    </View>
  );
}

// === 3. Interactive Daily Bar Chart with Pace Guideline ===
// Simple Samajh: Bina kisi heavy library ke simple `<View>` + Flexbox se bar graph banaya hai!
// Har bar ki height `(aajKaKharch / maxVal) * chartHeight` se nikalti hai, aur tap karne par `selectedIdx` upar amount badge dikhata hai.
export function DailyBarChart({ data, currency, dailyLimit, maxBars = 14 }) {
  const { theme } = useFinance();
  const [selectedIdx, setSelectedIdx] = useState(null);

  if (!data || data.length === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          No daily data available for this range.
        </Text>
      </View>
    );
  }

  const displayData = data.slice(-maxBars);
  // Sabse zyada kharch (ya dailyLimit) dhoondhte hain taaki sabse lamba bar 100% height par fit ho
  const maxVal = Math.max(
    ...displayData.map((d) => d.amount),
    dailyLimit && dailyLimit > 0 ? dailyLimit : 0,
    10
  );

  const chartHeight = 148;
  // Dashed orange "Pace" line ki bottom position daily limit ke ratio se calculate hoti hai
  const paceBottom =
    dailyLimit && dailyLimit > 0
      ? Math.min(chartHeight - 10, (dailyLimit / maxVal) * (chartHeight - 12))
      : null;

  const selectedPoint = selectedIdx !== null ? displayData[selectedIdx] : null;

  return (
    <View style={styles.barChartWrap}>
      {selectedPoint ? (
        <View
          style={[
            styles.selectedBadge,
            { backgroundColor: theme.obsidian },
          ]}
        >
          <Text style={styles.selectedBadgeText}>
            {selectedPoint.label}: {formatCurrency(selectedPoint.amount, currency)}
          </Text>
        </View>
      ) : null}

      <View
        style={[
          styles.barPlot,
          {
            height: chartHeight,
            borderBottomColor: theme.border,
          },
        ]}
      >
        {paceBottom !== null ? (
          <View
            pointerEvents="none"
            style={[
              styles.paceLine,
              {
                bottom: paceBottom,
                borderColor: 'rgba(217, 119, 6, 0.75)',
              },
            ]}
          >
            <Text style={[styles.paceLabel, { backgroundColor: theme.card }]}>
              Pace {formatCurrency(dailyLimit, currency)}
            </Text>
          </View>
        ) : null}

        {displayData.map((point, idx) => {
          const barH =
            point.amount === 0
              ? 6
              : Math.max(8, Math.round((point.amount / maxVal) * (chartHeight - 16)));
          const isOver = dailyLimit && dailyLimit > 0 && point.amount > dailyLimit;
          const isZero = point.amount === 0;
          const isSelected = selectedIdx === idx;
          const barColor = isZero
            ? theme.border
            : isOver
            ? '#F43F5E'
            : isSelected
            ? '#059669'
            : '#10B981';

          const showLabel =
            displayData.length <= 7 ||
            (displayData.length <= 14
              ? idx % 2 === 0
              : idx % 5 === 0 || idx === displayData.length - 1);

          return (
            <Pressable
              key={point.date}
              onPress={() => setSelectedIdx(isSelected ? null : idx)}
              style={styles.barCol}
            >
              <View
                style={[
                  styles.barFill,
                  {
                    height: barH,
                    backgroundColor: barColor,
                    opacity: isSelected ? 1 : 0.9,
                  },
                ]}
              />
              <Text style={[styles.barLabel, { color: theme.textMuted }]} numberOfLines={1}>
                {showLabel
                  ? displayData.length <= 7
                    ? point.label
                    : point.label.split(' ')[1] || point.label
                  : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// === 4. Category Share SVG Donut Chart ===
// Simple Samajh: Har category ke `%` ko 360 degree me convert karke ek ke baad ek colored `<Path>` arc jodte hain jisse Donut chart banta hai.
export function CategoryDonutChart({ items, total, currency }) {
  const { theme } = useFinance();
  const size = 152;
  const strokeWidth = 18;
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;

  if (!items || items.length === 0 || total <= 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={[styles.emptyText, { color: theme.textMuted }]}>
          No expenses to chart yet.
        </Text>
      </View>
    );
  }

  const topItems = items.slice(0, 6);
  const segments = topItems.reduce((acc, item) => {
    const pct = Math.max(0, Math.min(100, Number(item.percent) || 0));
    const startPct = acc.length > 0 ? acc[acc.length - 1].endPct : 0;
    acc.push({ item, pct, startPct, endPct: startPct + pct });
    return acc;
  }, []);

  return (
    <View style={styles.donutWrap}>
      <View style={{ width: size, height: size, position: 'relative' }}>
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={theme.surfaceMuted}
            strokeWidth={strokeWidth}
          />
          {segments.map(({ item, pct, startPct, endPct }) => {
            if (pct <= 0.1) return null;
            if (pct >= 99.9) {
              return (
                <Circle
                  key={item.name}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                />
              );
            }
            const startAngle = (startPct / 100) * 360;
            const endAngle = Math.min(startAngle + 359.9, (endPct / 100) * 360);
            return (
              <Path
                key={item.name}
                d={describeArc(center, center, radius, startAngle, endAngle)}
                fill="none"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeLinecap="butt"
              />
            );
          })}
        </Svg>
        <View
          pointerEvents="none"
          style={[styles.donutOverlay, { width: size, height: size }]}
        >
          <Text style={[styles.donutTotalLabel, { color: theme.textMuted }]}>Total</Text>
          <Text style={[styles.donutTotalValue, { color: theme.text }]} numberOfLines={1}>
            {formatCurrency(total, currency, { compact: true })}
          </Text>
        </View>
      </View>

      <View style={styles.legendList}>
        {topItems.map((item) => (
          <View key={item.name} style={styles.legendRow}>
            <View style={styles.legendLeft}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={[styles.legendName, { color: theme.text }]} numberOfLines={1}>
                {item.name}
              </Text>
            </View>
            <View style={styles.legendRight}>
              <Text style={[styles.legendPct, { color: theme.textMuted }]}>
                {Math.round(item.percent)}%
              </Text>
              <Text style={[styles.legendAmt, { color: theme.text }]}>
                {formatCurrency(item.amount, currency)}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

// === 5. Component Styles ===
const styles = StyleSheet.create({
  ringOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringScoreText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '800',
    includeFontPadding: false,
  },
  emptyChart: {
    paddingVertical: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 13,
  },
  barChartWrap: {
    width: '100%',
    paddingTop: 8,
  },
  selectedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  barPlot: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    borderBottomWidth: 1,
    paddingBottom: 22,
    position: 'relative',
  },
  paceLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    zIndex: 5,
    alignItems: 'flex-end',
  },
  paceLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
    paddingHorizontal: 6,
    marginTop: -8,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barFill: {
    width: '82%',
    maxWidth: 26,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  barLabel: {
    position: 'absolute',
    bottom: -19,
    fontSize: 10,
    fontWeight: '600',
  },
  donutWrap: {
    alignItems: 'center',
    gap: 18,
  },
  donutOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  donutTotalLabel: {
    fontSize: 11,
    fontWeight: '600',
    includeFontPadding: false,
  },
  donutTotalValue: {
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
    includeFontPadding: false,
  },
  legendList: {
    width: '100%',
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendName: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendPct: {
    fontSize: 12,
  },
  legendAmt: {
    fontSize: 13,
    fontWeight: '700',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/charts/FinanceCharts.js)
 * ============================================================================
 * - SVG Arc Path (`describeArc` / `polarToCartesian`): Converts angular progress percentages into exact SVG `A rx ry ...` arc paths.
 * - Interactive Bar Tooltip (`selectedIdx`): Uses local React state to highlight a tapped day and display its exact spend badge.
 * - `includeFontPadding: false`: Removes extra vertical font metrics on Android so donut center labels stay optically centered.
 * - Reference Pace Line (`paceBottom`): Positions a dashed target threshold line dynamically relative to the bar plot height.
 * ============================================================================
 */
