/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/constants/navigation.js
 * Layer: Layer 1 — Constants & Navigation Metadata
 *
 * MOTO:
 * Define the ordered list of Expo Router tab routes, human-readable labels,
 * and vector icons once so the bottom tab bar, header bar, and slide-over
 * HamburgerDrawer stay strictly synchronized.
 * ============================================================================
 */

import {
  Activity,
  BarChart3,
  Home,
  Landmark,
  PiggyBank,
  Settings,
  Target,
} from 'lucide-react-native';

// === Ordered Route Registry (matches app/(tabs)/*.js filenames) ===
export const NAV_ROUTES = [
  { name: 'index', label: 'Home', icon: Home },
  { name: 'goals', label: 'Goals', icon: Target },
  { name: 'account', label: 'Account', icon: Landmark },
  { name: 'savings', label: 'Savings', icon: PiggyBank },
  { name: 'summary', label: 'Summary', icon: Activity },
  { name: 'history', label: 'History', icon: BarChart3 },
  { name: 'settings', label: 'Settings', icon: Settings },
];

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (constants/navigation.js)
 * ============================================================================
 * - Route Metadata Registry (`NAV_ROUTES`): Maps Expo Router file names (`index`, `goals`, etc.) to UI labels and Lucide icon references.
 * - Component-as-Value (`icon: Home`): Stores React component references in plain JS objects for dynamic `<Icon />` rendering.
 * ============================================================================
 */
