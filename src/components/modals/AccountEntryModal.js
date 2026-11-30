/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/modals/AccountEntryModal.js
 * Layer: Layer 5 — Domain Form Modal Components
 *
 * MOTO:
 * Capture manual credit (`+ Add Money`) or debit (`- Deduct Money`) entries on
 * the vault-protected Account screen, showing the real-time resulting balance
 * before submission.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ACCOUNT_QUICK_AMOUNTS } from '../../constants/defaults';
import { useFinance } from '../../hooks/useFinance';
import {
  formatCurrency,
  getCurrencySymbol,
  getTodayDate,
  isValidDateString,
} from '../../utils/format';
import { SheetModal } from '../ui/Modal';

// === 1. Account Credit / Debit Entry Modal ===
export function AccountEntryModal({ visible, onClose, initialMode = 'add' }) {
  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      title={initialMode === 'add' ? 'Add Money to Account' : 'Deduct Money from Account'}
      subtitle="Update your total available balance"
    >
      {visible ? <AccountEntryForm key={initialMode} onClose={onClose} initialMode={initialMode} /> : null}
    </SheetModal>
  );
}

function AccountEntryForm({ onClose, initialMode }) {
  const { db, theme, accountStats, addAccountEntry } = useFinance();
  const [type, setType] = useState(initialMode);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getTodayDate());
  const [error, setError] = useState('');

  // === 2. Live Balance Projection & Submission ===
  const parsedAmount = Number(amount) || 0;
  const symbol = getCurrencySymbol(db.settings.currency);
  const balanceAfter =
    type === 'add'
      ? accountStats.totalBalance + parsedAmount
      : accountStats.totalBalance - parsedAmount;

  const handleSubmit = () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    addAccountEntry({
      type,
      amount: parsedAmount,
      description:
        description.trim() || (type === 'add' ? 'Balance added' : 'Balance deducted'),
      date: isValidDateString(date) ? date.trim() : getTodayDate(),
    });
    onClose();
  };

  // === 3. Render Form Fields ===
  return (
    <>
      <View style={[styles.segmented, { backgroundColor: theme.surfaceMuted }]}>
        <Pressable
          onPress={() => setType('add')}
          style={[styles.segmentBtn, type === 'add' && { backgroundColor: theme.card }]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: type === 'add' ? '#10B981' : theme.textMuted },
            ]}
          >
            + Add Money
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setType('deduct')}
          style={[styles.segmentBtn, type === 'deduct' && { backgroundColor: theme.card }]}
        >
          <Text
            style={[
              styles.segmentText,
              { color: type === 'deduct' ? theme.text : theme.textMuted },
            ]}
          >
            − Deduct Money
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.amountBox,
          { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
        ]}
      >
        <View style={styles.amountHeader}>
          <Text style={[styles.label, { color: theme.textMuted }]}>Amount</Text>
          <Text
            style={[
              styles.afterText,
              { color: balanceAfter < 0 ? '#DC2626' : '#10B981' },
            ]}
          >
            Balance after: {formatCurrency(balanceAfter, db.settings.currency)}
          </Text>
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
          {ACCOUNT_QUICK_AMOUNTS.map((preset) => (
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

      <FloatingInput
        label="Description"
        value={description}
        onChangeText={setDescription}
        placeholder="e.g. Salary, Bank deposit, ATM withdrawal..."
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

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <View style={[styles.modalFooter, { borderTopColor: theme.border }]}>
        <Pressable
          onPress={onClose}
          style={[styles.footerCancelBtn, { backgroundColor: theme.surfaceMuted }]}
        >
          <Text style={[styles.footerCancelText, { color: theme.textMuted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={handleSubmit}
          style={[styles.footerSubmitBtn, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Text style={[styles.footerSubmitText, { color: theme.primaryBtnText }]}>
            {type === 'add' ? 'Add Money' : 'Deduct Money'}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

// === Floating Label Input ===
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
        style={[floatStyles.input, { color: theme.text }]}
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

// === 4. Component Styles ===
const styles = StyleSheet.create({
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
 * IMPORTANT KEYWORDS & CONCEPTS (components/modals/AccountEntryModal.js)
 * ============================================================================
 * - Segmented Mode Switch (`add` | `deduct`): Toggles whether the entry adds to or subtracts from `accountStats.totalBalance`.
 * - `balanceAfter`: Instant preview showing the exact resulting Account balance before committing.
 * - `ACCOUNT_QUICK_AMOUNTS`: Quick-tap preset buttons sourced from `constants/defaults.js`.
 * ============================================================================
 */
