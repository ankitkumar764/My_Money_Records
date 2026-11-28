/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/savings.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/savings` tab route in Expo Router to SavingsScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/SavingsScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/savings.js)
 * ============================================================================
 * - File-Based Routing (`savings.js`): Filename automatically maps to the `/savings` tab route matched by `Tabs.Screen name="savings"`.
 * - Thin Re-Export Pattern: Keeps route mapping isolated from vault-gated UI and chart state inside `SavingsScreen.js`.
 * ============================================================================
 */
