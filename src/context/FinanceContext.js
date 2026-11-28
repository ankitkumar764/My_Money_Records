/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/context/FinanceContext.js
 * Layer: Layer 4 — Global State Management (React Context & Provider)
 *
 * MOTO:
 * Hold the single runtime snapshot (`db`), hydrate from SQLite on boot, derive
 * reactive metrics (`goalProgressList`, `accountStats`, `totalSavings`), and
 * expose atomic mutations, vault auth, notifications, and CSV/JSON backups.
 * ============================================================================
 */

import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getTheme } from '../constants/theme';
import { configureNotifications, sendThresholdNotification } from '../services/notifications';
import {
  createEmptyDatabase,
  createSampleDatabase,
  loadDatabaseAsync,
  normalizeDatabase,
  saveDatabaseAsync,
} from '../services/sqliteStorage';
import {
  hashVaultPassword,
  registerFingerprintCredential,
  verifyFingerprintCredential,
  verifyVaultPassword,
} from '../services/vaultAuth';
import { calculateGoalProgress } from '../utils/calculations';
import { escapeCsvCell, generateId, getTodayDate } from '../utils/format';

// === 1. Exported React Context Object (consumed by src/hooks/useFinance.js) ===
export const FinanceContext = createContext(null);

// === 2. Root Provider Component ===
export function FinanceProvider({ children }) {
  const [db, setDb] = useState(() => createEmptyDatabase());
  const [hydrated, setHydrated] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState(null);
  const [isLocked, setIsLocked] = useState(false);
  const [savingsUnlocked, setSavingsUnlocked] = useState(false);
  const [accountUnlocked, setAccountUnlocked] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Global modal states so Header, HamburgerDrawer, and all screens share one clean modal controller
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [targetGoalId, setTargetGoalId] = useState(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);

  const dbRef = useRef(db);
  useEffect(() => {
    dbRef.current = db;
  }, [db]);

  // === 3. Initial SQLite Hydration & Notification Setup ===
  useEffect(() => {
    configureNotifications();
    loadDatabaseAsync().then((loaded) => {
      setDb(loaded);
      dbRef.current = loaded;
      if (loaded.settings.pinEnabled && loaded.settings.pinCode) {
        setIsLocked(true);
      }
      setHydrated(true);
    });
  }, []);

  const theme = useMemo(() => getTheme(db.settings.darkMode), [db.settings.darkMode]);

  // === 4. Toast Banner Queue & Atomic State Commit Helpers ===
  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((message, tone = 'info') => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const commit = useCallback((mutator) => {
    const clone = JSON.parse(JSON.stringify(dbRef.current));
    const next = normalizeDatabase(mutator(clone));
    dbRef.current = next;
    setDb(next);
    saveDatabaseAsync(next).catch(() => {});
    return next;
  }, []);

  const replaceDb = useCallback((nextDb) => {
    const normalized = normalizeDatabase(nextDb);
    dbRef.current = normalized;
    setDb(normalized);
    saveDatabaseAsync(normalized).catch(() => {});
    return normalized;
  }, []);

  // === 5. Shared Modal Controllers ===
  const openDeductExpense = useCallback((exp = null, goalId = null) => {
    setEditingExpense(exp);
    setTargetGoalId(goalId);
    setExpenseModalOpen(true);
  }, []);

  const closeDeductExpense = useCallback(() => {
    setExpenseModalOpen(false);
    setEditingExpense(null);
    setTargetGoalId(null);
  }, []);

  const openGoalModal = useCallback((goal = null) => {
    setEditingGoal(goal);
    setGoalModalOpen(true);
  }, []);

  const closeGoalModal = useCallback(() => {
    setGoalModalOpen(false);
    setEditingGoal(null);
  }, []);

  // === 6. Derived Goal Progress & App PIN Lock Actions ===
  const goalProgressList = useMemo(() => {
    const list = db.goals.map((g) =>
      calculateGoalProgress(g, db.expenses, db.settings.currency)
    );
    return list.sort((a, b) => {
      const rank = { active: 0, upcoming: 1, ended: 2 };
      if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
      return b.goal.startDate.localeCompare(a.goal.startDate);
    });
  }, [db.goals, db.expenses, db.settings.currency]);

  const primaryGoal = useMemo(() => {
    if (selectedGoalId) {
      const found = goalProgressList.find((g) => g.goal.id === selectedGoalId);
      if (found) return found;
    }
    return goalProgressList.find((g) => g.status === 'active') ?? goalProgressList[0] ?? null;
  }, [goalProgressList, selectedGoalId]);

  const unlockApp = useCallback(
    (pin) => {
      if (pin === db.settings.pinCode) {
        setIsLocked(false);
        return true;
      }
      return false;
    },
    [db.settings.pinCode]
  );

  const lockApp = useCallback(() => {
    if (db.settings.pinEnabled && db.settings.pinCode) {
      setIsLocked(true);
    }
  }, [db.settings.pinEnabled, db.settings.pinCode]);

  // === 7. Onboarding, Sample Seeding & Full Reset ===
  const completeOnboarding = useCallback(
    ({ userName, currency, goalName, startDate, endDate, goalAmount, useSampleData }) => {
      if (useSampleData) {
        const sample = createSampleDatabase();
        sample.settings.userName = (userName || '').trim() || sample.settings.userName;
        sample.settings.currency = currency;
        replaceDb(sample);
        setSelectedGoalId(sample.goals[0]?.id ?? null);
        pushToast('Sample 15-day goal loaded.', 'success');
        return;
      }

      const nowIso = new Date().toISOString();
      const fresh = createEmptyDatabase({
        userName: (userName || '').trim(),
        currency,
        onboardingCompleted: true,
      });

      if (goalAmount > 0) {
        const id = generateId('goal');
        fresh.goals.push({
          id,
          name: (goalName || '').trim() || 'Spending Goal',
          startDate,
          endDate: endDate >= startDate ? endDate : startDate,
          totalAmount: goalAmount,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        setSelectedGoalId(id);
      }

      replaceDb(fresh);
      pushToast('Your spending goal is ready.', 'success');
    },
    [pushToast, replaceDb]
  );

  const loadSampleData = useCallback(() => {
    const sample = createSampleDatabase();
    replaceDb(sample);
    setSelectedGoalId(sample.goals[0]?.id ?? null);
    pushToast('Sample data loaded.', 'success');
  }, [pushToast, replaceDb]);

  const clearAllData = useCallback(() => {
    const empty = createEmptyDatabase({
      onboardingCompleted: true,
      currency: dbRef.current.settings.currency,
      darkMode: dbRef.current.settings.darkMode,
    });
    replaceDb(empty);
    setSelectedGoalId(null);
    setIsLocked(false);
    setSavingsUnlocked(false);
    setAccountUnlocked(false);
    pushToast('All data cleared.', 'info');
  }, [pushToast, replaceDb]);

  // === 8. Goals & Expense CRUD + Threshold Alerts ===
  const saveGoal = useCallback(
    (payload) => {
      const nowIso = new Date().toISOString();
      const createdId = payload.id ?? generateId('goal');
      commit((draft) => {
        if (payload.id) {
          draft.goals = draft.goals.map((g) =>
            g.id === payload.id
              ? { ...g, ...payload, id: payload.id, updatedAt: nowIso }
              : g
          );
        } else {
          draft.goals.unshift({
            ...payload,
            id: createdId,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
        return draft;
      });
      setSelectedGoalId(createdId);
      pushToast(payload.id ? 'Goal updated.' : 'Date-range goal created.', 'success');
      return createdId;
    },
    [commit, pushToast]
  );

  const deleteGoal = useCallback(
    (id) => {
      commit((draft) => {
        draft.goals = draft.goals.filter((g) => g.id !== id);
        draft.expenses = draft.expenses.filter((e) => e.goalId !== id);
        return draft;
      });
      if (selectedGoalId === id) setSelectedGoalId(null);
      pushToast('Goal deleted.', 'info');
    },
    [commit, pushToast, selectedGoalId]
  );

  const addExpense = useCallback(
    (payload) => {
      const nowIso = new Date().toISOString();
      const updated = commit((draft) => {
        draft.expenses.unshift({
          ...payload,
          id: generateId('exp'),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        return draft;
      });

      if (updated.settings.alertsEnabled && payload.goalId) {
        const goal = updated.goals.find((g) => g.id === payload.goalId);
        if (goal) {
          const gp = calculateGoalProgress(goal, updated.expenses, updated.settings.currency);
          if (gp.percentUsed > 100) {
            const msg = `Goal "${goal.name}" exceeded!`;
            pushToast(msg, 'error');
            sendThresholdNotification('Goal Limit Exceeded', msg);
            return;
          }
          if (gp.percentUsed >= 85) {
            const msg = `${Math.round(gp.percentUsed)}% of "${goal.name}" used.`;
            pushToast(msg, 'warning');
            sendThresholdNotification('Goal Pace Warning', msg);
            return;
          }
        }
      }
      pushToast('Expense deducted.', 'success');
    },
    [commit, pushToast]
  );

  const updateExpense = useCallback(
    (id, patch) => {
      commit((draft) => {
        draft.expenses = draft.expenses.map((e) =>
          e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
        );
        return draft;
      });
      pushToast('Expense updated.', 'success');
    },
    [commit, pushToast]
  );

  const deleteExpense = useCallback(
    (id) => {
      commit((draft) => {
        draft.expenses = draft.expenses.filter((e) => e.id !== id);
        return draft;
      });
      pushToast('Deduction removed.', 'info');
    },
    [commit, pushToast]
  );

  // === 9. Savings & Account Ledger Actions ===
  const totalSavings = useMemo(
    () => db.savings.reduce((sum, entry) => sum + Number(entry.amount || 0), 0),
    [db.savings]
  );

  const addSaving = useCallback(
    (payload) => {
      const nowIso = new Date().toISOString();
      commit((draft) => {
        draft.savings.unshift({
          ...payload,
          id: generateId('sav'),
          createdAt: nowIso,
        });
        return draft;
      });
      pushToast('Added to savings.', 'success');
    },
    [commit, pushToast]
  );

  const deleteSaving = useCallback(
    (id) => {
      commit((draft) => {
        draft.savings = draft.savings.filter((s) => s.id !== id);
        return draft;
      });
      pushToast('Saving entry removed.', 'info');
    },
    [commit, pushToast]
  );

  const lockSavings = useCallback(() => {
    setSavingsUnlocked(false);
  }, []);

  const accountStats = useMemo(() => {
    const totalAdded = db.accountEntries
      .filter((e) => e.type === 'add')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const totalManualDeducted = db.accountEntries
      .filter((e) => e.type === 'deduct')
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const totalGoalExpenses = db.settings.syncGoalExpensesToAccount
      ? db.expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0)
      : 0;
    return {
      totalAdded,
      totalManualDeducted,
      totalGoalExpenses,
      totalBalance: totalAdded - totalManualDeducted - totalGoalExpenses,
    };
  }, [db.accountEntries, db.expenses, db.settings.syncGoalExpensesToAccount]);

  const addAccountEntry = useCallback(
    (payload) => {
      const nowIso = new Date().toISOString();
      commit((draft) => {
        draft.accountEntries.unshift({
          ...payload,
          id: generateId('acc'),
          createdAt: nowIso,
        });
        return draft;
      });
      pushToast(
        payload.type === 'add' ? 'Money added to Account.' : 'Money deducted from Account.',
        'success'
      );
    },
    [commit, pushToast]
  );

  const deleteAccountEntry = useCallback(
    (id) => {
      commit((draft) => {
        draft.accountEntries = draft.accountEntries.filter((e) => e.id !== id);
        return draft;
      });
      pushToast('Account entry removed.', 'info');
    },
    [commit, pushToast]
  );

  const lockAccount = useCallback(() => {
    setAccountUnlocked(false);
  }, []);

  // === 10. Shared Account & Savings Vault Authentication ===
  const setupVaultAuth = useCallback(
    async (password, enableFingerprint, target) => {
      const trimmed = (password || '').trim();
      if (trimmed.length < 4) {
        return { ok: false, error: 'Password must be at least 4 characters.' };
      }
      const hash = await hashVaultPassword(trimmed);
      let credentialId = '';
      let biometricEnabled = false;
      let warning;

      if (enableFingerprint) {
        const reg = await registerFingerprintCredential();
        if (reg.ok) {
          credentialId = reg.credentialId;
          biometricEnabled = true;
        } else {
          warning = reg.error;
        }
      }

      commit((draft) => {
        draft.settings.savingsPasswordHash = hash;
        draft.settings.savingsBiometricEnabled = biometricEnabled;
        draft.settings.savingsCredentialId = credentialId;
        return draft;
      });

      if (target === 'account') setAccountUnlocked(true);
      else setSavingsUnlocked(true);

      pushToast(
        biometricEnabled
          ? `${target === 'account' ? 'Account' : 'Savings'} locked with password & fingerprint.`
          : 'Vault password set.',
        'success'
      );
      return { ok: true, warning };
    },
    [commit, pushToast]
  );

  const setupAccountAuth = useCallback(
    (password, enableFingerprint) => setupVaultAuth(password, enableFingerprint, 'account'),
    [setupVaultAuth]
  );

  const setupSavingsAuth = useCallback(
    (password, enableFingerprint) => setupVaultAuth(password, enableFingerprint, 'savings'),
    [setupVaultAuth]
  );

  const unlockAccountWithPassword = useCallback(
    async (password) => {
      if (!db.settings.savingsPasswordHash) return false;
      const ok = await verifyVaultPassword((password || '').trim(), db.settings.savingsPasswordHash);
      if (ok) setAccountUnlocked(true);
      return ok;
    },
    [db.settings.savingsPasswordHash]
  );

  const unlockSavingsWithPassword = useCallback(
    async (password) => {
      if (!db.settings.savingsPasswordHash) return false;
      const ok = await verifyVaultPassword((password || '').trim(), db.settings.savingsPasswordHash);
      if (ok) setSavingsUnlocked(true);
      return ok;
    },
    [db.settings.savingsPasswordHash]
  );

  const unlockAccountWithFingerprint = useCallback(async () => {
    if (!db.settings.savingsBiometricEnabled) {
      return {
        ok: false,
        error: 'Fingerprint is not enabled yet. Unlock with password and enable fingerprint.',
      };
    }
    const res = await verifyFingerprintCredential();
    if (res.ok) {
      setAccountUnlocked(true);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  }, [db.settings.savingsBiometricEnabled]);

  const unlockSavingsWithFingerprint = useCallback(async () => {
    if (!db.settings.savingsBiometricEnabled) {
      return {
        ok: false,
        error: 'Fingerprint is not enabled yet. Unlock with password and enable fingerprint.',
      };
    }
    const res = await verifyFingerprintCredential();
    if (res.ok) {
      setSavingsUnlocked(true);
      return { ok: true };
    }
    return { ok: false, error: res.error };
  }, [db.settings.savingsBiometricEnabled]);

  const enableSavingsFingerprint = useCallback(async () => {
    const reg = await registerFingerprintCredential();
    if (!reg.ok) return { ok: false, error: reg.error };
    commit((draft) => {
      draft.settings.savingsBiometricEnabled = true;
      draft.settings.savingsCredentialId = reg.credentialId;
      return draft;
    });
    pushToast('Fingerprint enabled for Account & Savings.', 'success');
    return { ok: true };
  }, [commit, pushToast]);

  const disableSavingsFingerprint = useCallback(() => {
    commit((draft) => {
      draft.settings.savingsBiometricEnabled = false;
      draft.settings.savingsCredentialId = '';
      return draft;
    });
    pushToast('Fingerprint disabled for Vault.', 'info');
  }, [commit, pushToast]);

  const changeSavingsPassword = useCallback(
    async (currentPassword, newPassword) => {
      if (db.settings.savingsPasswordHash) {
        const matches = await verifyVaultPassword(
          (currentPassword || '').trim(),
          db.settings.savingsPasswordHash
        );
        if (!matches) return { ok: false, error: 'Current password is incorrect.' };
      }
      const trimmedNew = (newPassword || '').trim();
      if (trimmedNew.length < 4) {
        return { ok: false, error: 'New password must be at least 4 characters.' };
      }
      const nextHash = await hashVaultPassword(trimmedNew);
      commit((draft) => {
        draft.settings.savingsPasswordHash = nextHash;
        return draft;
      });
      pushToast('Vault password updated.', 'success');
      return { ok: true };
    },
    [commit, db.settings.savingsPasswordHash, pushToast]
  );

  // === 11. Categories, Preferences & CSV/JSON Backups ===
  const addCustomCategory = useCallback(
    (name, icon, color) => {
      const trimmed = (name || '').trim();
      if (!trimmed) return;
      commit((draft) => {
        draft.categories.push({
          id: generateId('cat'),
          name: trimmed,
          icon,
          color,
          isCustom: true,
        });
        return draft;
      });
      pushToast(`Category "${trimmed}" added.`, 'success');
    },
    [commit, pushToast]
  );

  const deleteCustomCategory = useCallback(
    (id) => {
      commit((draft) => {
        draft.categories = draft.categories.filter((c) => c.id !== id || !c.isCustom);
        draft.expenses = draft.expenses.map((e) =>
          e.categoryId === id ? { ...e, categoryId: 'cat_other' } : e
        );
        return draft;
      });
      pushToast('Category removed.', 'info');
    },
    [commit, pushToast]
  );

  const updateSettings = useCallback(
    (patch) => {
      commit((draft) => {
        draft.settings = { ...draft.settings, ...patch };
        return draft;
      });
    },
    [commit]
  );

  const exportTransactionsCsv = useCallback(async () => {
    try {
      const header = ['Date', 'Time', 'Goal', 'Category', 'Description', 'Amount', 'Method'];
      const rows = [header.join(',')];
      for (const exp of db.expenses) {
        const goalName = db.goals.find((g) => g.id === exp.goalId)?.name ?? 'General';
        const catName = db.categories.find((c) => c.id === exp.categoryId)?.name ?? 'Other';
        rows.push(
          [
            exp.date,
            exp.time,
            goalName,
            catName,
            exp.description,
            exp.amount,
            exp.paymentMethod,
          ]
            .map(escapeCsvCell)
            .join(',')
        );
      }
      const file = new File(Paths.document, `mymoney_expenses_${getTodayDate()}.csv`);
      file.create({ overwrite: true });
      await file.write(rows.join('\n'));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'text/csv' });
      }
      pushToast('CSV exported.', 'success');
    } catch {
      pushToast('Could not export CSV.', 'error');
    }
  }, [db.categories, db.expenses, db.goals, pushToast]);

  const exportBackupJson = useCallback(async () => {
    try {
      const file = new File(Paths.document, `mymoney_backup_${getTodayDate()}.json`);
      file.create({ overwrite: true });
      await file.write(JSON.stringify(db, null, 2));
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/json' });
      }
      pushToast('Backup JSON exported.', 'success');
    } catch {
      pushToast('Could not export backup.', 'error');
    }
  }, [db, pushToast]);

  const pickAndImportBackupJson = useCallback(async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (res.canceled || !res.assets?.[0]?.uri) return;
      const pickedFile = new File(res.assets[0].uri);
      const content = await pickedFile.text();
      const parsed = JSON.parse(content);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.expenses)) {
        pushToast('Invalid backup file.', 'error');
        return;
      }
      replaceDb({
        ...createEmptyDatabase(),
        ...parsed,
        settings: {
          ...createEmptyDatabase().settings,
          ...(parsed.settings ?? {}),
          onboardingCompleted: true,
        },
      });
      pushToast('Backup restored.', 'success');
    } catch {
      pushToast('Could not read backup JSON.', 'error');
    }
  }, [pushToast, replaceDb]);

  // === 12. Context Provider Value Binding ===
  return (
    <FinanceContext.Provider
      value={{
        db,
        hydrated,
        theme,
        selectedGoalId,
        setSelectedGoalId,
        goalProgressList,
        primaryGoal,
        isLocked,
        unlockApp,
        lockApp,
        toasts,
        pushToast,
        dismissToast,
        completeOnboarding,
        loadSampleData,
        clearAllData,
        saveGoal,
        deleteGoal,
        addExpense,
        updateExpense,
        deleteExpense,
        totalSavings,
        addSaving,
        deleteSaving,
        accountStats,
        addAccountEntry,
        deleteAccountEntry,
        accountUnlocked,
        setupAccountAuth,
        unlockAccountWithPassword,
        unlockAccountWithFingerprint,
        lockAccount,
        savingsUnlocked,
        setupSavingsAuth,
        unlockSavingsWithPassword,
        unlockSavingsWithFingerprint,
        enableSavingsFingerprint,
        disableSavingsFingerprint,
        changeSavingsPassword,
        lockSavings,
        addCustomCategory,
        deleteCustomCategory,
        updateSettings,
        exportTransactionsCsv,
        exportBackupJson,
        pickAndImportBackupJson,
        expenseModalOpen,
        editingExpense,
        targetGoalId,
        openDeductExpense,
        closeDeductExpense,
        goalModalOpen,
        editingGoal,
        openGoalModal,
        closeGoalModal,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (context/FinanceContext.js)
 * ============================================================================
 * - `createContext` / `<FinanceContext.Provider>`: Broadcasts global state and actions down the React tree without prop drilling.
 * - `useRef` (`dbRef`): Holds the latest mutable-safe snapshot so rapid sequential `commit()` calls never read stale closures.
 * - `useCallback` / `useMemo`: Memoizes action callbacks and expensive derived analytics (`goalProgressList`, `accountStats`).
 * - Expo SDK 58 `File` / `Paths` & `DocumentPicker` / `Sharing`: Handles native CSV/JSON export and offline restore workflows.
 * - Optimistic State + Async SQLite (`commit`): Updates UI synchronously first while persisting atomically to SQLite in the background.
 * ============================================================================
 */
