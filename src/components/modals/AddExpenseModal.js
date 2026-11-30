/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/modals/AddExpenseModal.js
 * Layer: Layer 5 — Domain Form Modal Components
 *
 * MOTO:
 * Provide a unified slide-up sheet for adding or editing a daily expense,
 * previewing remaining goal balance live, selecting categories & payment
 * channels, and updating SQLite through FinanceContext.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, Animated } from 'react-native';
import { EXPENSE_QUICK_AMOUNTS, PAYMENT_METHODS } from '../../constants/defaults';
import { resolveJewelColor } from '../../constants/theme';
import { useFinance } from '../../hooks/useFinance';
import {
  formatCurrency,
  getCurrencySymbol,
  getCurrentTime,
  getTodayDate,
  isValidDateString,
} from '../../utils/format';
import { CategoryIcon } from '../ui/CategoryIcon';
import { SheetModal } from '../ui/Modal';

// === 1. Add / Edit Expense Modal ===
export function AddExpenseModal() {
  const { expenseModalOpen, editingExpense, targetGoalId, closeDeductExpense } = useFinance();
  return (
    <SheetModal
      visible={expenseModalOpen}
      onClose={closeDeductExpense}
      title={editingExpense ? 'Edit Expense' : 'Deduct Daily Expense'}
      subtitle="Every entry immediately adjusts your remaining goal balance."
    >
      {expenseModalOpen ? (
        <AddExpenseForm
          key={`${editingExpense?.id ?? 'new'}-${targetGoalId ?? 'auto'}`}
          editingExpense={editingExpense}
          targetGoalId={targetGoalId}
          closeDeductExpense={closeDeductExpense}
        />
      ) : null}
    </SheetModal>
  );
}

function AddExpenseForm({ editingExpense, targetGoalId, closeDeductExpense }) {
  const { db, theme, goalProgressList, primaryGoal, addExpense, updateExpense } = useFinance();

  const [amount, setAmount] = useState(editingExpense ? String(editingExpense.amount) : '');
  const [goalId, setGoalId] = useState(
    editingExpense
      ? editingExpense.goalId ?? primaryGoal?.goal.id ?? ''
      : targetGoalId ?? primaryGoal?.goal.id ?? db.goals[0]?.id ?? ''
  );
  const [categoryId, setCategoryId] = useState(
    editingExpense ? editingExpense.categoryId : db.categories[0]?.id ?? 'cat_food'
  );
  const [description, setDescription] = useState(
    editingExpense ? editingExpense.description || '' : ''
  );
  const [date, setDate] = useState(editingExpense ? editingExpense.date : getTodayDate());
  const [time] = useState(
    editingExpense ? editingExpense.time || getCurrentTime() : getCurrentTime()
  );
  const [paymentMethod, setPaymentMethod] = useState(
    editingExpense ? editingExpense.paymentMethod || 'UPI' : 'UPI'
  );
  const [error, setError] = useState('');
  const [noteFocused, setNoteFocused] = useState(false);
  const [dateFocused, setDateFocused] = useState(false);

  // === 3. Live Balance Impact & Validation ===
  const parsedAmount = Number(amount) || 0;
  const selectedProgress = goalProgressList.find((g) => g.goal.id === goalId) ?? null;
  const currentRemaining = selectedProgress
    ? selectedProgress.remaining +
      (editingExpense && editingExpense.goalId === goalId ? editingExpense.amount : 0)
    : null;
  const remainingAfter = currentRemaining !== null ? currentRemaining - parsedAmount : null;
  const symbol = getCurrencySymbol(db.settings.currency);

  const handleSubmit = () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    const cleanDate = isValidDateString(date) ? date.trim() : getTodayDate();
    const payload = {
      goalId: goalId || undefined,
      amount: parsedAmount,
      categoryId,
      description: description.trim(),
      date: cleanDate,
      time,
      paymentMethod,
    };

    if (editingExpense) {
      updateExpense(editingExpense.id, payload);
    } else {
      addExpense(payload);
    }
    closeDeductExpense();
  };

  // === 4. Render Form Fields ===
  return (
    <>
      <View
        style={[
          styles.amountBox,
          { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
        ]}
      >
        <View style={styles.amountHeader}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Expense Amount</Text>
          {remainingAfter !== null ? (
            <Text
              style={[
                styles.afterText,
                { color: remainingAfter < 0 ? '#DC2626' : '#10B981' },
              ]}
            >
              Left after: {formatCurrency(remainingAfter, db.settings.currency)}
            </Text>
          ) : null}
        </View>
        <View style={styles.amountInputRow}>
          <Text style={[styles.currencyBig, { color: theme.text }]}>{symbol}</Text>
          <TextInput
            value={amount}
            onChangeText={(t) => {
              setAmount(t.replace(/[^0-9.]/g, ''));
              setError('');
            }}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={theme.textMuted}
            style={[styles.amountInput, { color: theme.text }]}
          />
        </View>
        <View style={styles.quickRow}>
          {EXPENSE_QUICK_AMOUNTS.map((preset) => (
            <Pressable
              key={preset}
              onPress={() => {
                setAmount(String((Number(amount) || 0) + preset));
                setError('');
              }}
              style={[
                styles.quickChip,
                { backgroundColor: theme.card, borderColor: theme.borderStrong },
              ]}
            >
              <Text style={[styles.quickChipText, { color: theme.text }]}>
                +{symbol}
                {preset}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {goalProgressList.length > 1 ? (
        <View>
          <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
            Deduct From Goal
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.goalChipsRow}>
              {goalProgressList.map((gp) => {
                const active = gp.goal.id === goalId;
                return (
                  <Pressable
                    key={gp.goal.id}
                    onPress={() => setGoalId(gp.goal.id)}
                    style={[
                      styles.goalChip,
                      {
                        backgroundColor: active ? theme.primaryBtnBg : theme.surfaceSubtle,
                        borderColor: active ? theme.primaryBtnBg : theme.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.goalChipText,
                        { color: active ? theme.primaryBtnText : theme.text },
                      ]}
                    >
                      {gp.goal.name} ({formatCurrency(gp.remaining, db.settings.currency)})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        </View>
      ) : null}

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>Category</Text>
        <View style={styles.catGrid}>
          {db.categories.map((cat, idx) => {
            const active = categoryId === cat.id;
            const accent = resolveJewelColor(cat.id, cat.color, idx);
            return (
              <Pressable
                key={cat.id}
                onPress={() => setCategoryId(cat.id)}
                style={[
                  styles.catBtn,
                  {
                    backgroundColor: active ? theme.primaryBtnBg : theme.surfaceSubtle,
                    borderColor: active ? theme.primaryBtnBg : theme.borderStrong,
                  },
                ]}
              >
                <CategoryIcon
                  name={cat.icon}
                  size={15}
                  color={active ? theme.primaryBtnText : accent}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.catBtnText,
                    { color: active ? theme.primaryBtnText : theme.text },
                  ]}
                >
                  {cat.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Note & Date — full-width stacked with focus highlight */}
      <FloatingInput
        label="Note (Optional)"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Lunch, Auto, Coffee..."
        theme={theme}
      />
      <FloatingInput
        label="Date"
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        theme={theme}
        keyboardType="numeric"
        maxLength={10}
      />

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>Paid Via</Text>
        <View style={[styles.segmented, { backgroundColor: theme.surfaceMuted }]}>
          {PAYMENT_METHODS.map((pm) => {
            const active = paymentMethod === pm;
            return (
              <Pressable
                key={pm}
                onPress={() => setPaymentMethod(pm)}
                style={[
                  styles.segmentBtn,
                  active && { backgroundColor: theme.card },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? theme.text : theme.textMuted },
                  ]}
                >
                  {pm}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
        <Pressable
          onPress={closeDeductExpense}
          style={[styles.footerCancelBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <Text style={[styles.footerCancelText, { color: theme.textMuted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          style={[styles.footerSubmitBtn, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Text style={[styles.footerSubmitText, { color: theme.primaryBtnText }]}>
            {editingExpense ? 'Save Changes' : 'Deduct Expense'}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

// === Floating Label Input Component ===
function FloatingInput({ label, value, onChangeText, placeholder, theme, keyboardType, maxLength }) {
  const [focused, setFocused] = useState(false);
  const isActive = focused || value?.length > 0;

  return (
    <View
      style={[
        floatStyles.wrapper,
        {
          backgroundColor: theme.surfaceSubtle,
          borderColor: focused ? '#10B981' : theme.borderStrong,
          borderWidth: focused ? 2 : 1,
        },
      ]}
    >
      {/* Floating label */}
      <Text
        style={[
          floatStyles.label,
          {
            color: focused ? '#10B981' : theme.textMuted,
            fontSize: isActive ? 11 : 14,
            top: isActive ? 8 : 18,
          },
        ]}
      >
        {label}
      </Text>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        placeholder={isActive ? placeholder : ''}
        placeholderTextColor={theme.textMuted}
        keyboardType={keyboardType || 'default'}
        maxLength={maxLength}
        style={[
          floatStyles.input,
          { color: theme.text },
        ]}
      />
    </View>
  );
}

const floatStyles = StyleSheet.create({
  wrapper: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 22,
    paddingBottom: 10,
    minHeight: 64,
    justifyContent: 'flex-end',
  },
  label: {
    position: 'absolute',
    left: 14,
    fontWeight: '600',
  },
  input: {
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 0,
  },
});

// === 5. Component Styles ===
const styles = StyleSheet.create({
  amountBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  amountHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
  },
  afterText: {
    fontSize: 12,
    fontWeight: '700',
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
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
  },
  quickChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  goalChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  goalChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  goalChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catBtn: {
    width: '48%',
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catBtnText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  textInput: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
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
 * IMPORTANT KEYWORDS & CONCEPTS (components/modals/AddExpenseModal.js)
 * ============================================================================
 * - Dual Mode (`editingExpense` vs null): Pre-fills fields for editing an existing record or resets defaults for a new deduction.
 * - Live Goal Impact (`remainingAfter`): Subtracts typed `parsedAmount` in real time, adding back the previous amount during edits.
 * - Centralized Presets (`EXPENSE_QUICK_AMOUNTS`, `PAYMENT_METHODS`): Pulled cleanly from `constants/defaults.js`.
 * - `resolveJewelColor`: Assigns high-contrast accents consistently across category chips.
 * ============================================================================
 */
