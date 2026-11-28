/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/ui/BrandLogo.js
 * Layer: Layer 5 — Reusable UI Primitives
 *
 * MOTO:
 * Render the crisp vector MyMoney monogram mark and wordmark lockup across
 * onboarding, PIN lock, navigation drawer, and top app bar variants.
 * ============================================================================
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useFinance } from '../../hooks/useFinance';

// === 1. Vector Monogram Tile ===
export function BrandMark({ size = 'md' }) {
  const { theme } = useFinance();
  const boxSize = size === 'sm' ? 30 : size === 'lg' ? 56 : 36;
  const radius = size === 'sm' ? 9 : size === 'lg' ? 16 : 11;
  const svgSize = size === 'sm' ? 17 : size === 'lg' ? 32 : 20;

  return (
    <View
      style={[
        styles.markBox,
        {
          width: boxSize,
          height: boxSize,
          borderRadius: radius,
          backgroundColor: theme.obsidian,
          borderColor: theme.isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.08)',
        },
      ]}
    >
      <Svg width={svgSize} height={svgSize} viewBox="0 0 36 36" fill="none">
        <Defs>
          <RadialGradient id="sheen" cx="85%" cy="15%" r="55%">
            <Stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
            <Stop offset="100%" stopColor="#10B981" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="30" cy="6" r="14" fill="url(#sheen)" />
        <Path
          d="M8.5 25V12.5C8.5 11.4 9.8 10.8 10.6 11.5L18 18"
          stroke="#FFFFFF"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M18 18L25.4 11.5C26.2 10.8 27.5 11.4 27.5 12.5V25"
          stroke="#34D399"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Circle cx="18" cy="24.5" r="2" fill="#34D399" />
      </Svg>
    </View>
  );
}

// === 2. Brand Lockup (Compact / Default / Inverse) ===
export function BrandLockup({ variant = 'default', subtitle = 'Smart Money Ledger' }) {
  const { theme } = useFinance();

  if (variant === 'compact') {
    return (
      <View style={styles.rowCompact}>
        <BrandMark size="sm" />
        <Text style={styles.wordmarkCompact} numberOfLines={1}>
          <Text style={{ color: theme.text }}>My</Text>
          <Text style={{ color: theme.isDark ? '#34D399' : '#059669' }}>Money</Text>
        </Text>
      </View>
    );
  }

  if (variant === 'inverse') {
    return (
      <View style={styles.rowDefault}>
        <BrandMark size="md" />
        <View>
          <Text style={styles.wordmarkInverse}>
            <Text style={{ color: '#FFFFFF' }}>My</Text>
            <Text style={{ color: '#34D399' }}>Money</Text>
          </Text>
          {subtitle ? <Text style={styles.subtitleInverse}>{subtitle}</Text> : null}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.rowDefault}>
      <BrandMark size="md" />
      <View>
        <Text style={styles.wordmarkDefault}>
          <Text style={{ color: theme.text }}>My</Text>
          <Text style={{ color: theme.isDark ? '#34D399' : '#059669' }}>Money</Text>
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitleDefault, { color: theme.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// === 3. Component Styles ===
const styles = StyleSheet.create({
  markBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  rowCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rowDefault: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  wordmarkCompact: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  wordmarkDefault: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  wordmarkInverse: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitleDefault: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
  },
  subtitleInverse: {
    fontSize: 11,
    fontWeight: '500',
    color: '#A1A1AA',
    marginTop: 2,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/ui/BrandLogo.js)
 * ============================================================================
 * - `react-native-svg` (`Svg`, `Path`, `Circle`, `RadialGradient`): Renders resolution-independent native vector graphics.
 * - `StyleSheet.create`: Pre-validates and caches layout style objects across re-renders.
 * - Variant Props (`compact` | `default` | `inverse`): Single component adapts cleanly for headers, cards, and dark hero banners.
 * ============================================================================
 */
