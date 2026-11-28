/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/constants/theme.js
 * Layer: Layer 1 — Constants & Design Tokens (Zero runtime dependencies)
 *
 * MOTO:
 * Provide a single source of truth for MyMoney's light/obsidian dark palettes,
 * category jewel colors, and payment-method accent tokens across every screen.
 * ============================================================================
 */

// === 1. Core Surface & Typography Palettes ===
export const LIGHT_THEME = {
  isDark: false,
  bg: '#F7F7F5',
  card: '#FFFFFF',
  surfaceMuted: '#F0F0ED',
  surfaceSubtle: '#F7F7F5',
  border: '#E6E6E2',
  borderStrong: '#D4D4D0',
  text: '#111111',
  textMuted: '#6E6E73',
  obsidian: '#111111',
  obsidianText: '#FFFFFF',
  obsidianSub: '#A1A1AA',
  emerald: '#10B981',
  emeraldDark: '#059669',
  emeraldBright: '#34D399',
  amber: '#D97706',
  amberBright: '#F59E0B',
  rose: '#DC2626',
  roseBright: '#F43F5E',
  blue: '#3B82F6',
  primaryBtnBg: '#111111',
  primaryBtnText: '#FFFFFF',
  backdrop: 'rgba(0, 0, 0, 0.45)',
};

export const DARK_THEME = {
  isDark: true,
  bg: '#0A0A0B',
  card: '#141416',
  surfaceMuted: '#1D1D21',
  surfaceSubtle: '#1D1D21',
  border: '#26262B',
  borderStrong: '#2C2C32',
  text: '#FAFAFA',
  textMuted: '#98989F',
  obsidian: '#18181B',
  obsidianText: '#FAFAFA',
  obsidianSub: '#A1A1AA',
  emerald: '#10B981',
  emeraldDark: '#10B981',
  emeraldBright: '#34D399',
  amber: '#F59E0B',
  amberBright: '#FBBF24',
  rose: '#F43F5E',
  roseBright: '#FB7185',
  blue: '#3B82F6',
  primaryBtnBg: '#FAFAFA',
  primaryBtnText: '#111111',
  backdrop: 'rgba(0, 0, 0, 0.72)',
};

// === 2. Category Jewel Accents ===
export const JEWEL_BY_CAT_ID = {
  cat_food: '#10B981',
  cat_travel: '#3B82F6',
  cat_shopping: '#8B5CF6',
  cat_bills: '#F59E0B',
  cat_health: '#F43F5E',
  cat_other: '#64748B',
};

export const FALLBACK_JEWELS = [
  '#10B981',
  '#3B82F6',
  '#8B5CF6',
  '#F59E0B',
  '#F43F5E',
  '#06B6D4',
];

const MONO_GRAYS = new Set([
  '#18181b',
  '#52525b',
  '#71717a',
  '#a1a1aa',
  '#78847d',
  '#0d9488',
]);

// === 3. Payment Method Colors & Theme Helpers ===
export const PM_COLORS = {
  UPI: '#10B981',
  Card: '#3B82F6',
  Cash: '#F59E0B',
  Other: '#8B5CF6',
};

export function resolveJewelColor(categoryId, storedColor, idx = 0) {
  if (JEWEL_BY_CAT_ID[categoryId]) return JEWEL_BY_CAT_ID[categoryId];
  if (storedColor && !MONO_GRAYS.has(String(storedColor).toLowerCase())) {
    return storedColor;
  }
  return FALLBACK_JEWELS[idx % FALLBACK_JEWELS.length];
}

export function getTheme(darkMode) {
  return darkMode ? DARK_THEME : LIGHT_THEME;
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (constants/theme.js)
 * ============================================================================
 * - `export const` / `export function`: ES module named exports sharing static tokens across layers.
 * - `new Set(...)`: Constant-time O(1) lookup collection used here to filter muted grayscale legacy colors.
 * - Design Tokens (`LIGHT_THEME` / `DARK_THEME`): Semantic color keys (`bg`, `card`, `border`, `obsidian`) so components swap themes without hardcoded hex values.
 * - Jewel Palette (`JEWEL_BY_CAT_ID`): High-contrast categorical colors ensuring charts and icons remain readable on both light and dark surfaces.
 * ============================================================================
 */
