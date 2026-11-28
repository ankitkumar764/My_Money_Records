/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/summary.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/summary` tab route in Expo Router to SummaryScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/SummaryScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/summary.js)
 * ============================================================================
 * - File-Based Routing (`summary.js`): Filename automatically maps to the `/summary` tab route matched by `Tabs.Screen name="summary"`.
 * - Thin Re-Export Pattern: Delegates score ring analytics and daily habit rendering to Layer 6 `SummaryScreen.js`.
 * ============================================================================
 */
