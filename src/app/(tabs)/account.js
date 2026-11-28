/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/account.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/account` tab route in Expo Router to AccountScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/AccountScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/account.js)
 * ============================================================================
 * - File-Based Routing (`account.js`): Filename automatically maps to the `/account` tab route matched by `Tabs.Screen name="account"`.
 * - Thin Re-Export Pattern: Keeps Expo Router entry points uniform and zero-overhead across all seven app tabs.
 * ============================================================================
 */
