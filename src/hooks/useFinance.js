/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/hooks/useFinance.js
 * Layer: Layer 4 — Custom Hooks (Context Consumer Abstraction)
 *
 * MOTO:
 * Provide a clean, fail-fast custom hook (`useFinance`) for screens, modals,
 * gates, and components to read global finance state and trigger actions
 * without importing `useContext` or `FinanceContext` directly.
 * ============================================================================
 */

import { useContext } from 'react';
import { FinanceContext } from '../context/FinanceContext';

// === Custom Finance Consumer Hook ===
export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) {
    throw new Error('useFinance must be used within FinanceProvider');
  }
  return ctx;
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (hooks/useFinance.js)
 * ============================================================================
 * - Custom Hook (`useFinance`): Encapsulates `useContext(FinanceContext)` following React's `use*` naming convention.
 * - Fail-Fast Guard (`if (!ctx) throw new Error(...)`): Catches missing `<FinanceProvider>` mistakes immediately during development.
 * - Layer Separation: Keeps screens and UI components decoupled from context implementation details.
 * ============================================================================
 */
