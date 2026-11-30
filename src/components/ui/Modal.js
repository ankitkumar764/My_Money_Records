/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/ui/Modal.js
 * Layer: Layer 5 — Reusable UI Primitives (Overlays & Feedback)
 *
 * MOTO:
 * Provide reusable overlay primitives—bottom `SheetModal`, destructive action
 * `ConfirmDialog`, and floating `ToastHost` banners—with safe-area padding
 * and iOS keyboard avoidance baked in once.
 * ============================================================================
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { useFinance } from '../../hooks/useFinance';

// === 1. Bottom-Sheet Modal Wrapper ===
export function SheetModal({ visible, onClose, title, subtitle, children }) {
  const { theme } = useFinance();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const scrollRef = useRef(null);

  // Android: keyboard height track karo
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => setKeyboardHeight(e.endCoordinates.height)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setKeyboardHeight(0)
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  useEffect(() => {
    if (!visible) setKeyboardHeight(0);
  }, [visible]);

  // Card ki max height: keyboard ke upar remaining space
  const maxCardHeight = keyboardHeight > 0
    ? screenHeight - keyboardHeight - insets.top - 20
    : screenHeight * 0.9;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOuter}
      >
        <Pressable style={[styles.backdrop, { backgroundColor: theme.backdrop }]} onPress={onClose} />
        <View
          style={[
            styles.sheetCard,
            {
              backgroundColor: theme.card,
              borderColor: theme.border,
              paddingBottom: Math.max(20, insets.bottom + 10),
              maxHeight: maxCardHeight,
              // Android: card keyboard ke upar uth jaaye
              marginBottom: Platform.OS === 'android' ? keyboardHeight : 0,
            },
          ]}
        >
          <View style={[styles.sheetHeader, { borderBottomColor: theme.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sheetTitle, { color: theme.text }]}>{title}</Text>
              {subtitle ? (
                <Text style={[styles.sheetSubtitle, { color: theme.textMuted }]}>{subtitle}</Text>
              ) : null}
            </View>
            <Pressable
              onPress={onClose}
              style={[styles.sheetCloseBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <X size={18} color={theme.textMuted} />
            </Pressable>
          </View>
          <ScrollView
            ref={scrollRef}
            contentContainerStyle={[
              styles.sheetBody,
              // Keyboard open ho toh extra scroll space do taaki sabhi inputs scroll karke dekhe jaa sakein
              keyboardHeight > 0 && { paddingBottom: keyboardHeight + 40 },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            keyboardDismissMode="interactive"
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// === 2. Centered Destructive Confirmation Dialog ===
export function ConfirmDialog({
  visible,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'danger',
}) {
  const { theme } = useFinance();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.confirmOverlay}>
        <Pressable style={[styles.backdrop, { backgroundColor: theme.backdrop }]} onPress={onClose} />
        <View
          style={[
            styles.confirmCard,
            { backgroundColor: theme.card, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.confirmTitle, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.confirmDesc, { color: theme.textMuted }]}>{description}</Text>
          <View style={styles.confirmBtns}>
            <Pressable
              onPress={onClose}
              style={[styles.cancelBtn, { backgroundColor: theme.surfaceMuted }]}
            >
              <Text style={[styles.cancelBtnText, { color: theme.textMuted }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onConfirm();
                onClose();
              }}
              style={[
                styles.confirmActionBtn,
                {
                  backgroundColor:
                    tone === 'danger'
                      ? '#DC2626'
                      : tone === 'warning'
                      ? '#D97706'
                      : theme.primaryBtnBg,
                },
              ]}
            >
              <Text style={styles.confirmActionText}>{confirmLabel}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

// === 3. Floating Toast Banner Queue ===
export function ToastHost() {
  const { toasts, dismissToast, theme } = useFinance();
  const insets = useSafeAreaInsets();

  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.toastHost, { bottom: Math.max(76, insets.bottom + 68) }]}
    >
      {toasts.map((toast) => {
        const bg =
          toast.tone === 'error'
            ? '#DC2626'
            : toast.tone === 'warning'
            ? '#D97706'
            : theme.primaryBtnBg;
        const fg =
          toast.tone === 'error' || toast.tone === 'warning' ? '#FFFFFF' : theme.primaryBtnText;
        return (
          <View key={toast.id} style={[styles.toastItem, { backgroundColor: bg }]}>
            <Text style={[styles.toastText, { color: fg }]}>{toast.message}</Text>
            <Pressable onPress={() => dismissToast(toast.id)} hitSlop={8}>
              <X size={16} color={fg} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

// === 4. Component Styles ===
const styles = StyleSheet.create({
  modalOuter: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheetCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    maxHeight: '90%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    gap: 10,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  sheetSubtitle: {
    fontSize: 12,
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetBody: {
    padding: 20,
    gap: 15,
  },
  confirmOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  confirmCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 20,
    gap: 10,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '800',
  },
  confirmDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  cancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
  confirmActionBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  toastHost: {
    position: 'absolute',
    left: 14,
    right: 14,
    gap: 8,
    zIndex: 99,
  },
  toastItem: {
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/ui/Modal.js)
 * ============================================================================
 * - `<Modal onRequestClose={...}>`: Native Android hardware back button & iOS modal dismissal support.
 * - `useSafeAreaInsets`: Reads bottom gesture-bar/home-indicator insets so bottom sheets and toasts stay clear of system controls.
 * - `KeyboardAvoidingView` & `keyboardShouldPersistTaps="handled"`: Prevents the soft keyboard from hiding inputs or blocking button taps.
 * - `pointerEvents="box-none"`: Allows taps behind `ToastHost` to pass through to screen content while toast dismiss buttons stay clickable.
 * ============================================================================
 */
