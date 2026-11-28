/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/modals/AddSavingModal.js
 * Layer: Layer 5 — Domain Form Modal Components
 *
 * MOTO:
 * Record a new deposit inside the vault-protected Savings ledger, letting
 * users pick quick top-up amounts and source tags (including existing goal
 * names or cash/bank sources).
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { DEFAULT_SAVING_SOURCES, SAVING_QUICK_AMOUNTS } from '../../constants/defaults';
import { useFinance } from '../../hooks/useFinance';
import { getCurrencySymbol, getTodayDate, isValidDateString } from '../../utils/format';
import { SheetModal } from '../ui/Modal';

// === 1. Add Saving Deposit Modal ===
export function AddSavingModal({ visible, onClose }) {
  return (
    <SheetModal
      visible={visible}
      onClose={onClose}
      title="Add to Savings"
      subtitle="Record saved money and note where it came from."
    >
      {visible ? <AddSavingForm onClose={onClose} /> : null}
    </SheetModal>
  );
}

function AddSavingForm({ onClose }) {
  const { db, theme, addSaving } = useFinance();
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(getTodayDate());
  const [error, setError] = useState('');

  // === 2. Derived Quick Source Chips & Validation ===
  const parsedAmount = Number(amount) || 0;
  const symbol = getCurrencySymbol(db.settings.currency);
  const quickSources = [...db.goals.slice(0, 2).map((g) => g.name), ...DEFAULT_SAVING_SOURCES].filter(
    (v, idx, arr) => arr.indexOf(v) === idx
  );

  const handleSubmit = () => {
    if (!parsedAmount || parsedAmount <= 0) {
      setError('Enter an amount greater than 0.');
      return;
    }
    addSaving({
      amount: parsedAmount,
      source: source.trim() || 'General',
      description: description.trim(),
      date: isValidDateString(date) ? date.trim() : getTodayDate(),
    });
    onClose();
  };

  // === 3. Render Form Fields ===
  return (
    <>
      <View
        style={[
          styles.amountBox,
          { backgroundColor: theme.surfaceSubtle, borderColor: theme.borderStrong },
        ]}
      >
        <Text style={[styles.label, { color: theme.textMuted }]}>Amount to Save</Text>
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
          {SAVING_QUICK_AMOUNTS.map((preset) => (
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

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
          Deducted From (Where)
        </Text>
        <TextInput
          value={source}
          onChangeText={setSource}
          placeholder="e.g., Pocket Money, Bank Account, Cash Wallet"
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
        <View style={[styles.quickRow, { marginTop: 8 }]}>
          {quickSources.map((item) => {
            const active = source === item;
            return (
              <Pressable
                key={item}
                onPress={() => setSource(active ? '' : item)}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: active ? theme.primaryBtnBg : theme.card,
                    borderColor: active ? theme.primaryBtnBg : theme.borderStrong,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    { color: active ? theme.primaryBtnText : theme.textMuted },
                  ]}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
          Description (Optional)
        </Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          placeholder="e.g., Saved leftover from weekly budget"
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

      <View>
        <Text style={[styles.label, { color: theme.textMuted, marginBottom: 6 }]}>
          Date (YYYY-MM-DD)
        </Text>
        <TextInput
          value={date}
          onChangeText={setDate}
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
          <Text style={[styles.footerSubmitText, { color: theme.primaryBtnText }]}>Add Money</Text>
        </Pressable>
      </View>
    </>
  );
}

// === 4. Component Styles ===
const styles = StyleSheet.create({
  amountBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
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
 * IMPORTANT KEYWORDS & CONCEPTS (components/modals/AddSavingModal.js)
 * ============================================================================
 * - Deduplication (`arr.indexOf(v) === idx`): Merges dynamic goal names with `DEFAULT_SAVING_SOURCES` without duplicates.
 * - Centralized Constants (`SAVING_QUICK_AMOUNTS`, `DEFAULT_SAVING_SOURCES`): Imported from `constants/defaults.js`.
 * - `isValidDateString`: Guards date strings against invalid formats before committing to SQLite.
 * ============================================================================
 */
