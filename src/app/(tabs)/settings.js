/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/settings.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/settings` tab route in Expo Router to SettingsScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/SettingsScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/settings.js)
 * ============================================================================
 * - File-Based Routing (`settings.js`): Filename automatically maps to the `/settings` tab route matched by `Tabs.Screen name="settings"`.
 * - Thin Re-Export Pattern: Delegates PIN, Vault, category, backup, and theme controls to Layer 6 `SettingsScreen.js`.
 * ============================================================================
 */
