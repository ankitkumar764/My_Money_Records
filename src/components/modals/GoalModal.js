/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/modals/GoalModal.js
 * Layer: Layer 5 — Domain Form Modal Components
 *
 * MOTO:
 * Provide a slide-up modal for creating or editing a date-range budget goal
 * with quick duration presets (`7D / 15D / 30D / This Month`) and live daily
 * safe-allowance calculation.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useFinance } from '../../hooks/useFinance';
import {
  addDays,
  diffDaysInclusive,
  formatCurrency,
  getCurrencySymbol,
  getMonthBounds,
  getTodayDate,
  isValidDateString,
} from '../../utils/format';
import { SheetModal } from '../ui/Modal';

// === 1. Create / Edit Date-Range Goal Modal ===
export function GoalModal() {
  const { goalModalOpen, editingGoal, closeGoalModal } = useFinance();
  return (
    <SheetModal
      visible={goalModalOpen}
      onClose={closeGoalModal}
      title={editingGoal ? 'Edit Date-Range Goal' : 'New Date-Range Goal'}
      subtitle="Set a spending limit between two dates and deduct daily expenses from it"
    >
      {goalModalOpen ? (
        <GoalForm
          key={editingGoal?.id ?? 'new-goal'}
          editingGoal={editingGoal}
          closeGoalModal={closeGoalModal}
        />
      ) : null}
    </SheetModal>
  );
}

function GoalForm({ editingGoal, closeGoalModal }) {
  const { db, theme, saveGoal } = useFinance();
  const today = getTodayDate();
  const symbol = getCurrencySymbol(db.settings.currency);

  const [name, setName] = useState(editingGoal ? editingGoal.name : '');
  const [startDate, setStartDate] = useState(editingGoal ? editingGoal.startDate : today);
  const [endDate, setEndDate] = useState(
    editingGoal ? editingGoal.endDate : addDays(today, 14)
  );
  const [amount, setAmount] = useState(editingGoal ? String(editingGoal.totalAmount) : '');
  const [error, setError] = useState('');

  // === 3. Duration Presets & Live Daily Allowance ===
  const applyPreset = (days) => {
    if (days === 'month') {
      const bounds = getMonthBounds(today);
      setStartDate(bounds.startDate);
      setEndDate(bounds.endDate);
      if (!name.trim()) setName(bounds.label);
    } else {
      setStartDate(today);
      setEndDate(addDays(today, days - 1));
      if (!name.trim()) setName(`${days}-Day Goal`);
    }
  };

  const validDates = isValidDateString(startDate) && isValidDateString(endDate);
  const totalDays =
    validDates && endDate >= startDate ? Math.max(1, diffDaysInclusive(startDate, endDate)) : 0;
  const parsedAmount = Number(amount) || 0;
  const dailyPreview = totalDays > 0 && parsedAmount > 0 ? parsedAmount / totalDays : 0;

  const handleSubmit = () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter a goal amount greater than 0.');
      return;
    }
    if (!validDates || endDate < startDate) {
      setError('Use valid YYYY-MM-DD dates with End Date on or after Start Date.');
      return;
    }
    saveGoal({
      id: editingGoal?.id,
      name: name.trim() || `${totalDays}-Day Goal`,
      startDate: startDate.trim(),
      endDate: endDate.trim(),
      totalAmount: parsedAmount,
    });
    closeGoalModal();
  };

  // === 4. Render Form Fields ===
  return (
    <>
      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
          Quick Duration
        </Text>
        <View style={styles.quickRow}>
          {[
            { label: '7 Days', val: 7 },
            { label: '15 Days', val: 15 },
            { label: '30 Days', val: 30 },
            { label: 'This Month', val: 'month' },
          ].map((p) => (
            <Pressable
              key={p.label}
              onPress={() => applyPreset(p.val)}
              style={[styles.presetBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.presetBtnText, { color: theme.text }]}>{p.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View
        style={[
          styles.amountBox,
          { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
        ]}
      >
        <Text style={[styles.label, { color: theme.textMuted }]}>Total Goal Amount</Text>
        <View style={styles.amountInputRow}>
          <Text style={[styles.currencyBig, { color: theme.text }]}>{symbol}</Text>
          <TextInput
            value={amount}
            onChangeText={(t) => {
              setAmount(t.replace(/[^0-9.]/g, ''));
              setError('');
            }}
            keyboardType="decimal-pad"
            placeholder="3000"
            placeholderTextColor={theme.textMuted}
            style={[styles.amountInput, { color: theme.text }]}
          />
        </View>
        {dailyPreview > 0 ? (
          <Text style={styles.previewGreen}>
            {formatCurrency(dailyPreview, db.settings.currency)} / day across {totalDays}{' '}
            {totalDays === 1 ? 'day' : 'days'}
          </Text>
        ) : null}
      </View>

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>Goal Name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g., 15-Day Allowance"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.textInput,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.borderStrong,
              color: theme.text,
            },
          ]}
        />
      </View>

      <View style={styles.twoCol}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
            Start Date
          </Text>
          <TextInput
            value={startDate}
            onChangeText={(t) => {
              setStartDate(t);
              setError('');
            }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textInput,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.borderStrong,
                color: theme.text,
              },
            ]}
          />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
            End Date {totalDays > 0 ? `(${totalDays}d)` : ''}
          </Text>
          <TextInput
            value={endDate}
            onChangeText={(t) => {
              setEndDate(t);
              setError('');
            }}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.textInput,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.borderStrong,
                color: theme.text,
              },
            ]}
          />
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
        <Pressable
          onPress={closeGoalModal}
          style={[styles.footerCancelBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <Text style={[styles.footerCancelText, { color: theme.textMuted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          style={[styles.footerSubmitBtn, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Text style={[styles.footerSubmitText, { color: theme.primaryBtnText }]}>
            {editingGoal ? 'Save Changes' : 'Create Goal'}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

// === 5. Component Styles ===
const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  presetBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  amountBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currencyBig: {
    fontSize: 24,
    fontWeight: '800',
  },
  amountInput: {
    flex: 1,
    fontSize: 30,
    fontWeight: '800',
    paddingVertical: 2,
  },
  previewGreen: {
    color: '#10B981',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  textInput: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  footerCancelBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerCancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
  footerSubmitBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerSubmitText: {
    fontSize: 14,
    fontWeight: '700',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/modals/GoalModal.js)
 * ============================================================================
 * - `diffDaysInclusive` & `getMonthBounds`: Pure date math helpers computing exact day spans and calendar month bounds.
 * - `applyPreset`: One-tap autofill for 7d/15d/30d/This Month durations and default goal labels.
 * - `dailyPreview`: Live daily allowance indicator (`parsedAmount / totalDays`) updated as the user types.
 * ============================================================================
 */
