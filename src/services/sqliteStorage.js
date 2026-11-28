/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/services/sqliteStorage.js
 * Layer: Layer 2 — Services & Offline Persistence (SQLite + AsyncStorage)
 *
 * MOTO:
 * Manage local device persistence using Expo SQLite (with WAL mode and atomic
 * transactions) mirrored with AsyncStorage preferences, plus schema seeding,
 * sample dataset generation, and safe state normalization.
 * ============================================================================
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_CATEGORIES, DEFAULT_SETTINGS } from '../constants/defaults';
import { addDays, getTodayDate } from '../utils/format';
import { SQLite } from './sqliteDriver';

// === 1. Storage Identifiers & Singleton DB Handle ===
const PREFS_KEY = 'mymoney_prefs_v1';
const WEB_DB_KEY = 'mymoney_web_db_v2';
let dbInstance = null;

// === 2. Factory & Schema Normalization Helpers ===
export function createEmptyDatabase(overrides = {}) {
  return {
    schemaVersion: 2,
    settings: { ...DEFAULT_SETTINGS, ...overrides },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    goals: [],
    expenses: [],
    savings: [],
    accountEntries: [],
  };
}

export function createSampleDatabase() {
  const today = getTodayDate();
  const start = addDays(today, -5);
  const end = addDays(today, 9);
  const yesterday = addDays(today, -1);
  const twoDaysAgo = addDays(today, -2);
  const fourDaysAgo = addDays(today, -4);
  const nowIso = new Date().toISOString();

  return {
    schemaVersion: 2,
    settings: {
      ...DEFAULT_SETTINGS,
      onboardingCompleted: true,
      userName: 'Aarav',
    },
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    goals: [
      {
        id: 'goal_15d',
        name: '15-Day Allowance',
        startDate: start,
        endDate: end,
        totalAmount: 3000,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'goal_trip',
        name: 'Weekend Outing',
        startDate: addDays(today, 2),
        endDate: addDays(today, 5),
        totalAmount: 1200,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    expenses: [
      {
        id: 'exp_1',
        goalId: 'goal_15d',
        amount: 120,
        categoryId: 'cat_food',
        description: 'Lunch & coffee',
        date: today,
        time: '13:15',
        paymentMethod: 'UPI',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'exp_2',
        goalId: 'goal_15d',
        amount: 45,
        categoryId: 'cat_travel',
        description: 'Metro ride',
        date: today,
        time: '09:10',
        paymentMethod: 'UPI',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'exp_3',
        goalId: 'goal_15d',
        amount: 180,
        categoryId: 'cat_food',
        description: 'Dinner with friends',
        date: yesterday,
        time: '20:30',
        paymentMethod: 'UPI',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'exp_4',
        goalId: 'goal_15d',
        amount: 299,
        categoryId: 'cat_bills',
        description: 'Mobile recharge',
        date: twoDaysAgo,
        time: '11:20',
        paymentMethod: 'UPI',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'exp_5',
        goalId: 'goal_15d',
        amount: 95,
        categoryId: 'cat_shopping',
        description: 'Notebooks & pens',
        date: fourDaysAgo,
        time: '16:10',
        paymentMethod: 'Cash',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ],
    savings: [
      {
        id: 'sav_1',
        amount: 500,
        source: 'Pocket Money',
        description: 'Set aside at start of week',
        date: yesterday,
        createdAt: nowIso,
      },
      {
        id: 'sav_2',
        amount: 250,
        source: '15-Day Allowance',
        description: 'Unused daily balance moved to savings',
        date: today,
        createdAt: nowIso,
      },
    ],
    accountEntries: [
      {
        id: 'acc_1',
        type: 'add',
        amount: 10000,
        description: 'Opening Balance · Bank & Wallet',
        date: start,
        createdAt: nowIso,
      },
      {
        id: 'acc_2',
        type: 'add',
        amount: 2000,
        description: 'Freelance side project payout',
        date: twoDaysAgo,
        createdAt: nowIso,
      },
      {
        id: 'acc_3',
        type: 'deduct',
        amount: 350,
        description: 'ATM cash transfer',
        date: yesterday,
        createdAt: nowIso,
      },
    ],
  };
}

export function normalizeDatabase(raw = {}) {
  const base = createEmptyDatabase();
  return {
    schemaVersion: 2,
    settings: { ...base.settings, ...(raw.settings ?? {}) },
    categories:
      Array.isArray(raw.categories) && raw.categories.length > 0
        ? raw.categories
        : base.categories,
    goals: Array.isArray(raw.goals) ? raw.goals : [],
    expenses: Array.isArray(raw.expenses) ? raw.expenses : [],
    savings: Array.isArray(raw.savings) ? raw.savings : [],
    accountEntries: Array.isArray(raw.accountEntries) ? raw.accountEntries : [],
  };
}

// === 3. SQLite Connection & Schema Migration ===
async function getDb() {
  if (!SQLite) return null;
  if (dbInstance) return dbInstance;
  const db = await SQLite.openDatabaseAsync('mymoney_ledger.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      icon TEXT NOT NULL,
      isCustom INTEGER NOT NULL,
      color TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      startDate TEXT NOT NULL,
      endDate TEXT NOT NULL,
      totalAmount REAL NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS expenses (
      id TEXT PRIMARY KEY NOT NULL,
      goalId TEXT,
      amount REAL NOT NULL,
      categoryId TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      time TEXT NOT NULL,
      paymentMethod TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      updatedAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS savings (
      id TEXT PRIMARY KEY NOT NULL,
      amount REAL NOT NULL,
      source TEXT NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS accountEntries (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      amount REAL NOT NULL,
      description TEXT NOT NULL,
      date TEXT NOT NULL,
      createdAt TEXT NOT NULL
    );
  `);
  dbInstance = db;
  return db;
}

// === 4. Read / Write Lifecycle Operations ===
export async function loadDatabaseAsync() {
  try {
    const db = await getDb();
    if (!db) {
      const rawWeb = await AsyncStorage.getItem(WEB_DB_KEY);
      if (rawWeb) return normalizeDatabase(JSON.parse(rawWeb));
      return createEmptyDatabase();
    }
    const settingRows = await db.getAllAsync('SELECT key, value FROM settings');
    let parsedSettings = {};
    const appRow = settingRows.find((r) => r.key === 'app_settings');
    if (appRow) {
      parsedSettings = JSON.parse(appRow.value);
    } else {
      const asyncPrefs = await AsyncStorage.getItem(PREFS_KEY);
      if (asyncPrefs) parsedSettings = JSON.parse(asyncPrefs);
    }

    const catRows = await db.getAllAsync('SELECT * FROM categories');
    const goalRows = await db.getAllAsync('SELECT * FROM goals');
    const expRows = await db.getAllAsync('SELECT * FROM expenses');
    const savRows = await db.getAllAsync('SELECT * FROM savings');
    const accRows = await db.getAllAsync('SELECT * FROM accountEntries');

    return normalizeDatabase({
      settings: parsedSettings,
      categories: catRows.map((c) => ({
        ...c,
        isCustom: Boolean(c.isCustom),
      })),
      goals: goalRows,
      expenses: expRows.map((e) => ({
        ...e,
        goalId: e.goalId || undefined,
      })),
      savings: savRows,
      accountEntries: accRows,
    });
  } catch {
    return createEmptyDatabase();
  }
}

export async function saveDatabaseAsync(nextDb) {
  const normalized = normalizeDatabase(nextDb);
  try {
    await AsyncStorage.setItem(PREFS_KEY, JSON.stringify(normalized.settings));
  } catch {
    // Best-effort AsyncStorage mirror
  }

  const db = await getDb();
  if (!db) {
    try {
      await AsyncStorage.setItem(WEB_DB_KEY, JSON.stringify(normalized));
    } catch {
      // Best-effort Web persistence
    }
    return normalized;
  }
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)',
      'app_settings',
      JSON.stringify(normalized.settings)
    );

    await db.runAsync('DELETE FROM categories');
    for (const c of normalized.categories) {
      await db.runAsync(
        'INSERT INTO categories (id, name, icon, isCustom, color) VALUES (?, ?, ?, ?, ?)',
        c.id,
        c.name,
        c.icon,
        c.isCustom ? 1 : 0,
        c.color || '#64748B'
      );
    }

    await db.runAsync('DELETE FROM goals');
    for (const g of normalized.goals) {
      await db.runAsync(
        'INSERT INTO goals (id, name, startDate, endDate, totalAmount, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?)',
        g.id,
        g.name,
        g.startDate,
        g.endDate,
        Number(g.totalAmount || 0),
        g.createdAt,
        g.updatedAt
      );
    }

    await db.runAsync('DELETE FROM expenses');
    for (const e of normalized.expenses) {
      await db.runAsync(
        'INSERT INTO expenses (id, goalId, amount, categoryId, description, date, time, paymentMethod, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        e.id,
        e.goalId ?? null,
        Number(e.amount || 0),
        e.categoryId,
        e.description || '',
        e.date,
        e.time || '12:00',
        e.paymentMethod || 'UPI',
        e.createdAt,
        e.updatedAt
      );
    }

    await db.runAsync('DELETE FROM savings');
    for (const s of normalized.savings) {
      await db.runAsync(
        'INSERT INTO savings (id, amount, source, description, date, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        s.id,
        Number(s.amount || 0),
        s.source || 'General',
        s.description || '',
        s.date,
        s.createdAt
      );
    }

    await db.runAsync('DELETE FROM accountEntries');
    for (const a of normalized.accountEntries) {
      await db.runAsync(
        'INSERT INTO accountEntries (id, type, amount, description, date, createdAt) VALUES (?, ?, ?, ?, ?, ?)',
        a.id,
        a.type || 'add',
        Number(a.amount || 0),
        a.description || '',
        a.date,
        a.createdAt
      );
    }
  });

  return normalized;
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (services/sqliteStorage.js)
 * ============================================================================
 * - `async` / `await`: Handles asynchronous native SQLite and AsyncStorage I/O without blocking the JS UI thread.
 * - `PRAGMA journal_mode = WAL`: Enables SQLite Write-Ahead Logging for faster, crash-safe concurrent mobile writes.
 * - `db.withTransactionAsync`: Executes DELETE + INSERT batches atomically so partial failures roll back cleanly.
 * - Singleton Connection (`dbInstance`): Reuses the opened database handle across reads/writes instead of reopening connections.
 * - `normalizeDatabase`: Defensive schema sanitizer ensuring imported JSON backups or older DB snapshots include every expected array/key.
 * ============================================================================
 */
