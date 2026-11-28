/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/history.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/history` tab route in Expo Router to HistoryScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/HistoryScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/history.js)
 * ============================================================================
 * - File-Based Routing (`history.js`): Filename automatically maps to the `/history` tab route matched by `Tabs.Screen name="history"`.
 * - Thin Re-Export Pattern: Delegates CSV export, filter state, and chart breakdowns to Layer 6 `HistoryScreen.js`.
 * ============================================================================
 */
