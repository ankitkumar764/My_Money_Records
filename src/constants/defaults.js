/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/constants/defaults.js
 * Layer: Layer 1 — Constants & Domain Defaults
 *
 * MOTO:
 * Centralize immutable app defaults—currencies, quick-entry chip presets,
 * payment methods, default categories, and initial settings schema—so screens,
 * modals, and storage never duplicate or drift out of sync.
 * ============================================================================
 */

// === 1. Supported Currencies ===
export const CURRENCIES = ['INR', 'USD', 'EUR', 'GBP'];

export const CURRENCY_CONFIG = {
  INR: { symbol: '₹', locale: 'en-IN' },
  USD: { symbol: '$', locale: 'en-US' },
  EUR: { symbol: '€', locale: 'de-DE' },
  GBP: { symbol: '£', locale: 'en-GB' },
};

// === 2. Quick-Action Presets & Payment Channels ===
export const PAYMENT_METHODS = ['UPI', 'Cash', 'Card', 'Other'];
export const EXPENSE_QUICK_AMOUNTS = [50, 100, 200, 500];
export const SAVING_QUICK_AMOUNTS = [100, 500, 1000, 2000];
export const ACCOUNT_QUICK_AMOUNTS = [100, 500, 1000, 5000];
export const DEFAULT_SAVING_SOURCES = ['Pocket Money', 'Bank / UPI', 'Cash'];

// === 3. Default Spending Categories ===
export const DEFAULT_CATEGORIES = [
  { id: 'cat_food', name: 'Food', icon: 'Utensils', isCustom: false, color: '#10B981' },
  { id: 'cat_travel', name: 'Travel', icon: 'Bus', isCustom: false, color: '#3B82F6' },
  { id: 'cat_shopping', name: 'Shopping', icon: 'ShoppingBag', isCustom: false, color: '#8B5CF6' },
  { id: 'cat_bills', name: 'Bills', icon: 'Smartphone', isCustom: false, color: '#F59E0B' },
  { id: 'cat_health', name: 'Health', icon: 'HeartPulse', isCustom: false, color: '#F43F5E' },
  { id: 'cat_other', name: 'Other', icon: 'Layers', isCustom: false, color: '#64748B' },
];

// === 4. Initial Settings Schema ===
export const DEFAULT_SETTINGS = {
  currency: 'INR',
  darkMode: false,
  pinEnabled: false,
  pinCode: '',
  savingsPasswordHash: '',
  savingsBiometricEnabled: false,
  savingsCredentialId: '',
  syncGoalExpensesToAccount: true,
  alertsEnabled: true,
  onboardingCompleted: true,
  userName: '',
};

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (constants/defaults.js)
 * ============================================================================
 * - Single Source of Truth (SSOT): Eliminates magic arrays/objects scattered across modals, screens, and SQLite seeders.
 * - Schema Baseline (`DEFAULT_SETTINGS`): Guarantees every persisted or restored backup contains every expected preference key.
 * - `isCustom` Flag: Distinguishes built-in seeded categories from user-created categories so default ones cannot be accidentally deleted.
 * ============================================================================
 */
