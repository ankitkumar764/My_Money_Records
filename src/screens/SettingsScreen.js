/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/screens/SettingsScreen.js
 * Layer: Layer 6 — Feature Screens (Preferences, Security & Backups)
 *
 * MOTO:
 * Let users configure their profile name, currency, light/obsidian dark
 * theme, threshold alerts, 4-digit App PIN, Vault password & biometrics,
 * custom categories, and local CSV/JSON backup & restore tools.
 * ============================================================================
 */

import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  Bell,
  Database,
  Download,
  Fingerprint,
  Lock,
  Moon,
  Plus,
  RefreshCw,
  Shield,
  Sun,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react-native';
import { AVAILABLE_ICON_NAMES, CategoryIcon } from '../components/ui/CategoryIcon';
import { ConfirmDialog } from '../components/ui/Modal';
import { CURRENCIES } from '../constants/defaults';
import { useFinance } from '../hooks/useFinance';

// === 1. App Settings & Security Screen ===
export default function SettingsScreen() {
  const {
    db,
    theme,
    updateSettings,
    addCustomCategory,
    deleteCustomCategory,
    exportTransactionsCsv,
    exportBackupJson,
    pickAndImportBackupJson,
    loadSampleData,
    clearAllData,
    lockApp,
    enableSavingsFingerprint,
    disableSavingsFingerprint,
    changeSavingsPassword,
    pushToast,
  } = useFinance();

  const [userName, setUserName] = useState(db.settings.userName || '');
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [newPin, setNewPin] = useState('');

  const [vaultModalOpen, setVaultModalOpen] = useState(false);
  const [currentSavPass, setCurrentSavPass] = useState('');
  const [newSavPass, setNewSavPass] = useState('');
  const [savPassError, setSavPassError] = useState('');

  const [catModalOpen, setCatModalOpen] = useState(false);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState('Coffee');

  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [confirmSampleOpen, setConfirmSampleOpen] = useState(false);

  // === 2. Action & Security Handlers ===
  const handleSaveProfile = () => {
    updateSettings({ userName: userName.trim() });
    pushToast('Preferences saved.', 'success');
  };

  // Simple Samajh: User ka 4-digit PIN regex (`/^\d{4}$/`) se verify karke `db.settings` me enable karta hai.
  const handleSetPin = () => {
    if (!/^\d{4}$/.test(newPin)) {
      pushToast('Enter a 4-digit numeric PIN.', 'error');
      return;
    }
    updateSettings({ pinEnabled: true, pinCode: newPin });
    setNewPin('');
    setPinModalOpen(false);
    pushToast('4-digit PIN lock enabled.', 'success');
  };

  const handleAddCategory = () => {
    if (!catName.trim()) return;
    addCustomCategory(catName, catIcon, '#52525B');
    setCatName('');
    setCatModalOpen(false);
  };

  // Simple Samajh: Vault password ko `changeSavingsPassword` ke through SHA-256 hash banakar save/update karta hai.
  const handleSaveVaultPassword = async () => {
    setSavPassError('');
    const res = await changeSavingsPassword(currentSavPass, newSavPass);
    if (!res.ok) {
      setSavPassError(res.error ?? 'Failed to update password.');
      return;
    }
    setCurrentSavPass('');
    setNewSavPass('');
    setVaultModalOpen(false);
  };

  // Simple Samajh: Phone ka fingerprint popup dikhakar Account & Savings ke liye biometric unlock ON/OFF karta hai.
  const handleToggleFingerprint = async () => {
    if (db.settings.savingsBiometricEnabled) {
      disableSavingsFingerprint();
    } else {
      const res = await enableSavingsFingerprint();
      if (!res.ok) pushToast(res.error ?? 'Could not enable fingerprint.', 'warning');
    }
  };

  // === 3. Render Settings Sections & Configuration Dialogs ===
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <View>
        <Text style={[styles.h1, { color: theme.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: theme.textMuted }]}>
          Personalize currency, theme, PIN security, categories, and offline backups.
        </Text>
      </View>

      {/* Profile & Currency */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Profile &amp; Currency</Text>
        <View>
          <Text style={[styles.label, { color: theme.textMuted }]}>Your Name</Text>
          <TextInput
            value={userName}
            onChangeText={setUserName}
            placeholder="Optional"
            placeholderTextColor={theme.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: theme.surfaceSubtle,
                borderColor: theme.border,
                color: theme.text,
              },
            ]}
          />
        </View>
        <View>
          <Text style={[styles.label, { color: theme.textMuted }]}>Currency</Text>
          <View style={styles.currRow}>
            {CURRENCIES.map((c) => {
              const active = db.settings.currency === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => updateSettings({ currency: c })}
                  style={[
                    styles.currChip,
                    {
                      backgroundColor: active ? theme.primaryBtnBg : theme.surfaceSubtle,
                      borderColor: active ? theme.primaryBtnBg : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.currText,
                      { color: active ? theme.primaryBtnText : theme.text },
                    ]}
                  >
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable
          onPress={handleSaveProfile}
          style={[styles.primaryBtn, { backgroundColor: theme.primaryBtnBg }]}
        >
          <Text style={[styles.primaryBtnText, { color: theme.primaryBtnText }]}>
            Save Profile
          </Text>
        </Pressable>
      </View>

      {/* Appearance & Alerts */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <Text style={[styles.cardTitle, { color: theme.text }]}>Appearance &amp; Alerts</Text>
        <View style={styles.switchRow}>
          <View style={styles.switchLeft}>
            {db.settings.darkMode ? (
              <Moon size={18} color={theme.text} />
            ) : (
              <Sun size={18} color="#D97706" />
            )}
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Dark Mode</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Switch light &amp; obsidian theme
              </Text>
            </View>
          </View>
          <Switch
            value={db.settings.darkMode}
            onValueChange={(v) => updateSettings({ darkMode: v })}
            trackColor={{ false: theme.borderStrong, true: '#16A34A' }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View
          style={[
            styles.switchRow,
            { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12 },
          ]}
        >
          <View style={styles.switchLeft}>
            <Bell size={18} color={theme.text} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.text }]}>Goal Threshold Alerts</Text>
              <Text style={[styles.rowSub, { color: theme.textMuted }]}>
                Notify when a goal hits 85% or 100%
              </Text>
            </View>
          </View>
          <Switch
            value={db.settings.alertsEnabled}
            onValueChange={(v) => updateSettings({ alertsEnabled: v })}
            trackColor={{ false: theme.borderStrong, true: '#16A34A' }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* App PIN Lock — Poore app ke launch par 4-digit lock lagane ke liye */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.iconTitleRow}>
          <Shield size={16} color={theme.text} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>App PIN Lock</Text>
        </View>
        <View style={styles.switchRow}>
          <Text style={[styles.rowSub, { color: theme.textMuted, flex: 1 }]}>
            {db.settings.pinEnabled
              ? '4-digit PIN lock is enabled'
              : 'Protect ledger with a 4-digit PIN'}
          </Text>
          {db.settings.pinEnabled ? (
            <View style={styles.btnPair}>
              <Pressable
                onPress={lockApp}
                style={[styles.smallBtn, { backgroundColor: theme.primaryBtnBg }]}
              >
                <Lock size={13} color={theme.primaryBtnText} />
                <Text style={[styles.smallBtnText, { color: theme.primaryBtnText }]}>Lock</Text>
              </Pressable>
              <Pressable
                onPress={() => updateSettings({ pinEnabled: false, pinCode: '' })}
                style={[styles.smallBtn, { backgroundColor: 'rgba(220,38,38,0.12)' }]}
              >
                <Text style={[styles.smallBtnText, { color: '#DC2626' }]}>Disable</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => setPinModalOpen(true)}
              style={[styles.smallBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.smallBtnText, { color: theme.text }]}>Set PIN</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Vault Lock — Sirf Account & Savings tabs ke liye alag password + Fingerprint */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.iconTitleRow}>
          <Fingerprint size={17} color={theme.text} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>
            Vault Lock (Account &amp; Savings)
          </Text>
        </View>

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Vault Password</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              {db.settings.savingsPasswordHash
                ? 'Required to open Account & Savings'
                : 'Not set yet (prompts on Account or Savings)'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              setSavPassError('');
              setCurrentSavPass('');
              setNewSavPass('');
              setVaultModalOpen(true);
            }}
            style={[styles.smallBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Text style={[styles.smallBtnText, { color: theme.text }]}>
              {db.settings.savingsPasswordHash ? 'Change' : 'Set Password'}
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.switchRow,
            { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12 },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowTitle, { color: theme.text }]}>Fingerprint Unlock</Text>
            <Text style={[styles.rowSub, { color: theme.textMuted }]}>
              {db.settings.savingsBiometricEnabled
                ? 'Biometric unlock active for Account & Savings'
                : 'Use device fingerprint to open Account & Savings'}
            </Text>
          </View>
          <Pressable
            onPress={handleToggleFingerprint}
            style={[
              styles.smallBtn,
              {
                backgroundColor: db.settings.savingsBiometricEnabled
                  ? 'rgba(220,38,38,0.12)'
                  : theme.primaryBtnBg,
              },
            ]}
          >
            <Text
              style={[
                styles.smallBtnText,
                {
                  color: db.settings.savingsBiometricEnabled
                    ? '#DC2626'
                    : theme.primaryBtnText,
                },
              ]}
            >
              {db.settings.savingsBiometricEnabled ? 'Disable' : 'Enable'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Categories */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.switchRow}>
          <View style={styles.iconTitleRow}>
            <Tag size={16} color={theme.text} />
            <Text style={[styles.cardTitle, { color: theme.text }]}>Categories</Text>
          </View>
          <Pressable onPress={() => setCatModalOpen(true)} style={styles.addLink}>
            <Plus size={14} color={theme.text} />
            <Text style={[styles.addLinkText, { color: theme.text }]}>Add</Text>
          </Pressable>
        </View>

        <View style={styles.catChipsWrap}>
          {db.categories.map((cat) => (
            <View
              key={cat.id}
              style={[
                styles.catChip,
                { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
              ]}
            >
              <CategoryIcon name={cat.icon} size={14} color={theme.text} />
              <Text style={[styles.catChipText, { color: theme.text }]}>{cat.name}</Text>
              {cat.isCustom ? (
                <Pressable onPress={() => deleteCustomCategory(cat.id)} hitSlop={6}>
                  <Trash2 size={13} color={theme.textMuted} />
                </Pressable>
              ) : null}
            </View>
          ))}
        </View>
      </View>

      {/* Backup & Data */}
      <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.border }]}>
        <View style={styles.iconTitleRow}>
          <Database size={16} color={theme.text} />
          <Text style={[styles.cardTitle, { color: theme.text }]}>Backup &amp; Data</Text>
        </View>

        <View style={styles.backupGrid}>
          <Pressable
            onPress={exportTransactionsCsv}
            style={[styles.backupBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Download size={14} color={theme.text} />
            <Text style={[styles.backupBtnText, { color: theme.text }]}>Export CSV</Text>
          </Pressable>
          <Pressable
            onPress={exportBackupJson}
            style={[styles.backupBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Download size={14} color={theme.text} />
            <Text style={[styles.backupBtnText, { color: theme.text }]}>JSON Backup</Text>
          </Pressable>
          <Pressable
            onPress={pickAndImportBackupJson}
            style={[
              styles.backupBtn,
              {
                backgroundColor: theme.surfaceSubtle,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
          >
            <Upload size={14} color={theme.text} />
            <Text style={[styles.backupBtnText, { color: theme.text }]}>Restore JSON</Text>
          </Pressable>
          <Pressable
            onPress={() => setConfirmSampleOpen(true)}
            style={[
              styles.backupBtn,
              {
                backgroundColor: theme.surfaceSubtle,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
          >
            <RefreshCw size={14} color={theme.text} />
            <Text style={[styles.backupBtnText, { color: theme.text }]}>Sample Data</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.switchRow,
            { borderTopWidth: 1, borderTopColor: theme.border, paddingTop: 12 },
          ]}
        >
          <Text style={[styles.rowSub, { color: theme.textMuted }]}>Reset everything</Text>
          <Pressable
            onPress={() => setConfirmClearOpen(true)}
            style={[styles.smallBtn, { backgroundColor: 'rgba(220,38,38,0.12)' }]}
          >
            <Text style={[styles.smallBtnText, { color: '#DC2626' }]}>Clear All Data</Text>
          </Pressable>
        </View>
      </View>

      {/* Set PIN Modal */}
      <Modal
        visible={pinModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPinModalOpen(false)}
      >
        <View style={styles.dialogOverlay}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>Set 4-Digit PIN</Text>
            <TextInput
              value={newPin}
              onChangeText={(t) => setNewPin(t.replace(/\D/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              placeholder="4 digits"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.pinInput,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
            <View style={styles.dialogBtns}>
              <Pressable
                onPress={() => setPinModalOpen(false)}
                style={[styles.dialogCancel, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={{ color: theme.textMuted, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSetPin}
                style={[styles.dialogConfirm, { backgroundColor: theme.primaryBtnBg }]}
              >
                <Text style={{ color: theme.primaryBtnText, fontWeight: '700' }}>Enable</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Vault Password Modal */}
      <Modal
        visible={vaultModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setVaultModalOpen(false)}
      >
        <View style={styles.dialogOverlay}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {db.settings.savingsPasswordHash ? 'Change Vault Password' : 'Set Vault Password'}
            </Text>
            {db.settings.savingsPasswordHash ? (
              <TextInput
                value={currentSavPass}
                onChangeText={(t) => {
                  setCurrentSavPass(t);
                  setSavPassError('');
                }}
                secureTextEntry
                placeholder="Current Password"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                    color: theme.text,
                  },
                ]}
              />
            ) : null}
            <TextInput
              value={newSavPass}
              onChangeText={(t) => {
                setNewSavPass(t);
                setSavPassError('');
              }}
              secureTextEntry
              placeholder="New Password (min 4 characters)"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
            {savPassError ? <Text style={styles.errorText}>{savPassError}</Text> : null}
            <View style={styles.dialogBtns}>
              <Pressable
                onPress={() => setVaultModalOpen(false)}
                style={[styles.dialogCancel, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={{ color: theme.textMuted, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveVaultPassword}
                style={[styles.dialogConfirm, { backgroundColor: theme.primaryBtnBg }]}
              >
                <Text style={{ color: theme.primaryBtnText, fontWeight: '700' }}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Category Modal */}
      <Modal
        visible={catModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCatModalOpen(false)}
      >
        <View style={styles.dialogOverlay}>
          <View
            style={[
              styles.dialogCard,
              { backgroundColor: theme.card, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.cardTitle, { color: theme.text }]}>Add Custom Category</Text>
            <TextInput
              value={catName}
              onChangeText={setCatName}
              placeholder="e.g., Coffee, Gym, Books"
              placeholderTextColor={theme.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: theme.surfaceSubtle,
                  borderColor: theme.border,
                  color: theme.text,
                },
              ]}
            />
            <View style={styles.iconGrid}>
              {AVAILABLE_ICON_NAMES.slice(0, 12).map((ic) => {
                const active = catIcon === ic;
                return (
                  <Pressable
                    key={ic}
                    onPress={() => setCatIcon(ic)}
                    style={[
                      styles.iconPickBtn,
                      {
                        backgroundColor: active ? theme.primaryBtnBg : theme.surfaceSubtle,
                        borderColor: active ? theme.primaryBtnBg : theme.border,
                      },
                    ]}
                  >
                    <CategoryIcon
                      name={ic}
                      size={16}
                      color={active ? theme.primaryBtnText : theme.text}
                    />
                  </Pressable>
                );
              })}
            </View>
            <View style={styles.dialogBtns}>
              <Pressable
                onPress={() => setCatModalOpen(false)}
                style={[styles.dialogCancel, { backgroundColor: theme.surfaceMuted }]}
              >
                <Text style={{ color: theme.textMuted, fontWeight: '600' }}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleAddCategory}
                style={[styles.dialogConfirm, { backgroundColor: theme.primaryBtnBg }]}
              >
                <Text style={{ color: theme.primaryBtnText, fontWeight: '700' }}>
                  Add Category
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={clearAllData}
        title="Clear All Data"
        description="Permanently delete all goals and expenses stored on this device?"
        confirmLabel="Clear Everything"
        tone="danger"
      />

      <ConfirmDialog
        visible={confirmSampleOpen}
        onClose={() => setConfirmSampleOpen(false)}
        onConfirm={loadSampleData}
        title="Load Sample Data"
        description="Replace current goals and expenses with a realistic 15-day sample?"
        confirmLabel="Load Sample"
        tone="warning"
      />
    </ScrollView>
  );
}

// === 4. Screen Styles ===
const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 15,
    paddingBottom: 28,
  },
  h1: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 18,
    gap: 13,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  iconTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 5,
  },
  input: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  currRow: {
    flexDirection: 'row',
    gap: 8,
  },
  currChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currText: {
    fontSize: 12,
    fontWeight: '700',
  },
  primaryBtn: {
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowSub: {
    fontSize: 12,
    marginTop: 1,
  },
  btnPair: {
    flexDirection: 'row',
    gap: 6,
  },
  smallBtn: {
    minHeight: 34,
    paddingHorizontal: 12,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  smallBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  addLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addLinkText: {
    fontSize: 12,
    fontWeight: '700',
  },
  catChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 11,
    borderWidth: 1,
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  backupGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  backupBtn: {
    width: '48.5%',
    minHeight: 42,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  backupBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  dialogOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  dialogCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  pinInput: {
    minHeight: 48,
    borderRadius: 12,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 10,
  },
  errorText: {
    color: '#DC2626',
    fontSize: 12,
    fontWeight: '600',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconPickBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  dialogCancel: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogConfirm: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (screens/SettingsScreen.js)
 * ============================================================================
 * - `CURRENCIES` (`constants/defaults.js`): Centralized currency options updating global formatting synchronously.
 * - Security Controls: Configures 4-digit numeric App PIN (`pinCode`), salted Vault password (`changeSavingsPassword`), and native biometrics.
 * - `AVAILABLE_ICON_NAMES` (`components/ui/CategoryIcon.js`): Allows adding custom categories persisted cleanly in SQLite.
 * - Offline File Workflows (`exportTransactionsCsv`, `exportBackupJson`, `pickAndImportBackupJson`): Full portable local backups with OS Share/Picker.
 * ============================================================================
 */
