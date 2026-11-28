/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/ui/CategoryIcon.js
 * Layer: Layer 5 — Reusable UI Primitives
 *
 * MOTO:
 * Map persisted category icon identifiers (`'Utensils'`, `'Bus'`, etc.) to
 * crisp `lucide-react-native` vector components and expose selectable icon
 * names for Settings' custom category builder.
 * ============================================================================
 */

import React from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Bus,
  CalendarCheck,
  Car,
  Coffee,
  Film,
  Flame,
  Gift,
  GraduationCap,
  Headphones,
  HeartPulse,
  Home,
  Laptop,
  Layers,
  PiggyBank,
  Plane,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  TrendingUp,
  User,
  Utensils,
  Wallet,
} from 'lucide-react-native';

// === 1. Icon Lookup Registry & Selectable Palette ===
const ICON_MAP = {
  Utensils,
  Bus,
  ShoppingBag,
  GraduationCap,
  Smartphone,
  Film,
  User,
  HeartPulse,
  Layers,
  ShieldCheck,
  Headphones,
  TrendingUp,
  PiggyBank,
  Award,
  CalendarCheck,
  Flame,
  Coffee,
  Car,
  Home,
  Plane,
  Laptop,
  BookOpen,
  Briefcase,
  Gift,
  Wallet,
  Sparkles,
};

export const AVAILABLE_ICON_NAMES = [
  'Utensils',
  'Bus',
  'ShoppingBag',
  'GraduationCap',
  'Smartphone',
  'Film',
  'User',
  'HeartPulse',
  'Coffee',
  'Car',
  'Home',
  'Plane',
  'Laptop',
  'Headphones',
  'BookOpen',
  'Briefcase',
  'Gift',
  'ShieldCheck',
  'TrendingUp',
  'PiggyBank',
  'Layers',
];

// === 2. Dynamic Vector Icon Component ===
export function CategoryIcon({ name, size = 16, color = '#111111', strokeWidth = 1.9 }) {
  const Icon = ICON_MAP[name] ?? Layers;
  return <Icon size={size} color={color} strokeWidth={strokeWidth} />;
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/ui/CategoryIcon.js)
 * ============================================================================
 * - Dynamic JSX Component Resolution (`const Icon = ICON_MAP[name] ?? Layers`): Safely resolves string identifiers from SQLite into React components with a fallback.
 * - `lucide-react-native`: Renders lightweight native SVG icons controlled by numeric `size`, `color`, and `strokeWidth`.
 * ============================================================================
 */
