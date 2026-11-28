/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/goals.js
 * Layer: Layer 7 — Expo Router Tab Entry Wrapper
 *
 * MOTO:
 * Bind the `/goals` tab route in Expo Router to GoalsScreen in Layer 6.
 * ============================================================================
 */

// === 1. Route-to-Screen Binding ===
export { default } from '../../screens/GoalsScreen';

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/goals.js)
 * ============================================================================
 * - File-Based Routing (`goals.js`): Filename automatically maps to the `/goals` tab route matched by `Tabs.Screen name="goals"`.
 * - Separation of Concerns: Router file handles only route registration while `src/screens/GoalsScreen.js` owns screen rendering.
 * ============================================================================
 */
