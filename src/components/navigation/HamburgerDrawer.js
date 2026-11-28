/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/components/navigation/HamburgerDrawer.js
 * Layer: Layer 5 — Navigation Shell Components
 *
 * MOTO:
 * Render the animated slide-over navigation rail showing all 7 app routes
 * from `constants/navigation.js`, vault lock badges on Account/Savings, and a
 * global quick `Deduct Expense` shortcut.
 * ============================================================================
 */

import React, { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock, Minus, X } from 'lucide-react-native';
import { NAV_ROUTES } from '../../constants/navigation';
import { useFinance } from '../../hooks/useFinance';
import { BrandLockup } from '../ui/BrandLogo';

// === 1. Animated Slide-Over Navigation Drawer ===
export function HamburgerDrawer({ visible, onClose, activeRoute, onNavigate }) {
  const { db, theme, accountUnlocked, savingsUnlocked, openDeductExpense } = useFinance();
  const insets = useSafeAreaInsets();
  const [slideAnim] = useState(() => new Animated.Value(-290));

  useEffect(() => {
    if (visible) {
      slideAnim.setValue(-290);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, slideAnim]);

  // === 2. Render Transparent Modal Backdrop + Slide Rail ===
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <Pressable style={[styles.backdrop, { backgroundColor: theme.backdrop }]} onPress={onClose} />

        <Animated.View
          style={[
            styles.drawer,
            {
              backgroundColor: theme.card,
              borderRightColor: theme.border,
              paddingTop: Math.max(18, insets.top + 8),
              paddingBottom: Math.max(18, insets.bottom + 8),
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <View style={styles.topSection}>
            <View style={styles.headerRow}>
              <BrandLockup subtitle="Smart Money Ledger" />
              <Pressable
                onPress={onClose}
                style={[styles.closeBtn, { backgroundColor: theme.surfaceMuted }]}
                accessibilityLabel="Close navigation menu"
              >
                <X size={18} color={theme.textMuted} />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {
                onClose();
                openDeductExpense(null, null);
              }}
              style={[styles.deductBtn, { backgroundColor: theme.primaryBtnBg }]}
            >
              <Minus size={16} color={theme.isDark ? '#10B981' : '#34D399'} />
              <Text style={[styles.deductBtnText, { color: theme.primaryBtnText }]}>
                Deduct Expense
              </Text>
            </Pressable>

            <ScrollView style={styles.navScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.navList}>
                {NAV_ROUTES.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.name;
                  const isVaultLocked =
                    (item.name === 'savings' && !savingsUnlocked) ||
                    (item.name === 'account' && !accountUnlocked);

                  return (
                    <Pressable
                      key={item.name}
                      onPress={() => {
                        onClose();
                        onNavigate(item.name);
                      }}
                      style={[
                        styles.navItem,
                        active && {
                          backgroundColor: theme.isDark
                            ? 'rgba(16, 185, 129, 0.18)'
                            : 'rgba(16, 185, 129, 0.12)',
                        },
                      ]}
                    >
                      <View style={styles.navItemLeft}>
                        <Icon
                          size={18}
                          color={
                            active
                              ? theme.isDark
                                ? '#34D399'
                                : '#059669'
                              : theme.textMuted
                          }
                        />
                        <Text
                          style={[
                            styles.navItemText,
                            {
                              color: active ? theme.text : theme.textMuted,
                              fontWeight: active ? '700' : '600',
                            },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </View>
                      {isVaultLocked ? <Lock size={14} color={theme.textMuted} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            {db.goals.length} {db.goals.length === 1 ? 'goal' : 'goals'} · {db.expenses.length}{' '}
            entries saved
          </Text>
        </Animated.View>
      </View>
    </Modal>
  );
}

// === 3. Component Styles ===
const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  drawer: {
    width: 280,
    maxWidth: '84%',
    height: '100%',
    borderRightWidth: 1,
    paddingHorizontal: 18,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 16,
  },
  topSection: {
    flex: 1,
    gap: 18,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deductBtn: {
    minHeight: 46,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  deductBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  navScroll: {
    flex: 1,
  },
  navList: {
    gap: 4,
  },
  navItem: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  navItemText: {
    fontSize: 14,
  },
  footerText: {
    fontSize: 11,
    paddingTop: 12,
    paddingHorizontal: 4,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (components/navigation/HamburgerDrawer.js)
 * ============================================================================
 * - `Animated.timing(..., { useNativeDriver: true })`: Runs horizontal `translateX` slide animation directly on the native UI thread at 60fps.
 * - `NAV_ROUTES` (`constants/navigation.js`): Single registry keeping drawer items synchronized with Expo Router's bottom tab routes.
 * - Vault Lock Indicators (`isVaultLocked`): Visually flags protected tabs (`Account`, `Savings`) before the user taps them.
 * ============================================================================
 */
