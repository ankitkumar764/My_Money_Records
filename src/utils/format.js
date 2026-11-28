/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/utils/format.js
 * Layer: Layer 3 — Pure Utilities (Zero React / Native side effects)
 *
 * MOTO:
 * Provide deterministic formatting and parsing helpers for currencies
 * (Indian & Western grouping), timezone-safe YYYY-MM-DD local dates, 12-hour
 * time strings, CSV cell escaping, and client ID generation.
 * ============================================================================
 */

import { CURRENCY_CONFIG } from '../constants/defaults';

// === 1. Currency Formatting & Number Grouping ===
export function getCurrencySymbol(currency = 'INR') {
  return CURRENCY_CONFIG[currency]?.symbol ?? '₹';
}

function formatGroupedNumber(num, currency, decimals) {
  const fixed = Math.abs(num).toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');

  let groupedInt = intPart;
  if (currency === 'INR') {
    if (intPart.length > 3) {
      const lastThree = intPart.slice(-3);
      const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      groupedInt = `${rest},${lastThree}`;
    }
  } else {
    groupedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  return decimals > 0 ? `${groupedInt}.${decPart}` : groupedInt;
}

export function formatCurrency(amount, currency = 'INR', options = {}) {
  const num = Number(amount) || 0;
  const cfg = CURRENCY_CONFIG[currency] ?? CURRENCY_CONFIG.INR;
  const abs = Math.abs(num);
  const decimals =
    options?.decimals !== undefined
      ? options.decimals
      : abs % 1 === 0
      ? 0
      : 2;

  let formatted;
  if (options?.compact && abs >= 100000) {
    if (currency === 'INR') {
      if (abs >= 10000000) {
        formatted = `${cfg.symbol}${(abs / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
      } else {
        formatted = `${cfg.symbol}${(abs / 100000).toFixed(1).replace(/\.0$/, '')}L`;
      }
    } else if (abs >= 1000000) {
      formatted = `${cfg.symbol}${(abs / 1000000).toFixed(1).replace(/\.0$/, '')}M`;
    } else {
      formatted = `${cfg.symbol}${(abs / 1000).toFixed(1).replace(/\.0$/, '')}K`;
    }
  } else {
    formatted = `${cfg.symbol}${formatGroupedNumber(abs, currency, decimals)}`;
  }

  if (num < 0) return `-${formatted}`;
  if (options?.showSign && num > 0) return `+${formatted}`;
  return formatted;
}

// === 2. Local Date & Time Helpers ===
export function formatLocalDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayDate() {
  return formatLocalDate(new Date());
}

export function getCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function parseLocalDate(dateStr) {
  if (!dateStr || typeof dateStr !== 'string') return new Date();
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y || 2025, (m || 1) - 1, d || 1);
}

export function addDays(dateStr, days) {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

export function diffDaysInclusive(startStr, endStr) {
  const start = parseLocalDate(startStr);
  const end = parseLocalDate(endStr);
  const ms = end.getTime() - start.getTime();
  return Math.floor(ms / (1000 * 60 * 60 * 24)) + 1;
}

export function getMonthBounds(dateStr) {
  const d = parseLocalDate(dateStr);
  const start = new Date(d.getFullYear(), d.getMonth(), 1);
  const end = new Date(d.getFullYear(), d.getMonth() + 1, 0);
  const label = start.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  return {
    startDate: formatLocalDate(start),
    endDate: formatLocalDate(end),
    label,
  };
}

export function formatReadableDate(dateStr) {
  const today = getTodayDate();
  const yesterday = addDays(today, -1);
  if (dateStr === today) return 'Today';
  if (dateStr === yesterday) return 'Yesterday';
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(dateStr) {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

// === 3. ID Generation, CSV Escaping & Input Validation ===
export function generateId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function isValidDateString(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || '').trim());
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (utils/format.js)
 * ============================================================================
 * - Regex Lookahead (`/\B(?=(\d{2})+(?!\d))/g`): Places commas cleanly using Indian numbering (Lakhs/Crores) vs Western thousands.
 * - Timezone-Safe Local Dates (`parseLocalDate`): Parses `YYYY-MM-DD` manually into local year/month/day to avoid UTC midnight shift bugs.
 * - Optional Chaining & Nullish Coalescing (`?.`, `??`): Safely reads `options` and defaults values without runtime crashes.
 * - RFC-4180 CSV Escaping (`escapeCsvCell`): Wraps cells containing commas, quotes, or newlines in escaped double quotes.
 * ============================================================================
 */
