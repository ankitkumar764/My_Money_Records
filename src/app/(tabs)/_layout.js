/**
 * ============================================================================
 * FILE MOTO & ARCHITECTURE LAYER
 * ============================================================================
 * File: src/app/(tabs)/_layout.js
 * Layer: Layer 7 — Expo Router Tabs Shell & Persistent Navigation Chrome
 *
 * MOTO:
 * Configure the 7-screen Expo Router `<Tabs>` navigator, render the persistent
 * top app bar (menu trigger, brand mark, active route pill, quick Deduct CTA),
 * render the scrollable bottom tab bar with vault lock indicators, and bind
 * the slide-over HamburgerDrawer.
 * ============================================================================
 */

import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Lock, Menu, Minus } from 'lucide-react-native';
import { useFinance } from '../../hooks/useFinance';
import { NAV_ROUTES } from '../../constants/navigation';
import { BrandLockup } from '../../components/ui/BrandLogo';
import { HamburgerDrawer } from '../../components/navigation/HamburgerDrawer';

// === 1. Persistent Mobile Top Header Bar ===
// Simple Samajh: Har screen ke upar chipka rehta hai — left me side menu button + logo + tab naam, right me quick "Deduct" button.
function TopAppBar({ activeRouteName, onOpenMenu }) {
  const { theme, openDeductExpense } = useFinance();
  const insets = useSafeAreaInsets();
  const routeMeta = NAV_ROUTES.find((r) => r.name === activeRouteName) ?? NAV_ROUTES[0];

  return (
    <View
      style={[
        styles.topBar,
        {
          paddingTop: insets.top + 6,
          backgroundColor: theme.card,
          borderBottomColor: theme.border,
        },
      ]}
    >
      <View style={styles.topLeft}>
        <Pressable
          onPress={onOpenMenu}
          style={[
            styles.menuBtn,
            { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
          ]}
          accessibilityLabel="Open navigation menu"
        >
          <Menu size={19} color={theme.text} />
        </Pressable>
        <BrandLockup variant="compact" />
        <Text style={[styles.topRouteTitle, { color: theme.textMuted }]} numberOfLines={1}>
          · {routeMeta.label}
        </Text>
      </View>

      <Pressable
        onPress={() => openDeductExpense(null, null)}
        style={[styles.topDeductBtn, { backgroundColor: theme.primaryBtnBg }]}
      >
        <Minus size={14} color={theme.isDark ? '#10B981' : '#34D399'} />
        <Text style={[styles.topDeductText, { color: theme.primaryBtnText }]}>Deduct</Text>
      </Pressable>
    </View>
  );
}

// === 2. Horizontally Scrollable Bottom Tab Bar ===
// Simple Samajh: Neeche wala tab bar `NAV_ROUTES` par loop chalakar `Pressable` buttons banata hai; Account/Savings locked ho toh chhota Lock icon dikhata hai.
function CustomTabBar({ state, emitter, navigateToTab, navigation }) {
  const { theme, accountUnlocked, savingsUnlocked } = useFinance();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleTabPress = (route, isFocused) => {
    const event = emitter?.emit?.({
      type: 'tabPress',
      target: route.key,
      canPreventDefault: true,
    });
    if (isFocused || event?.defaultPrevented) return;
    if (typeof navigateToTab === 'function') {
      navigateToTab(route.key);
    } else if (navigation?.navigate) {
      navigation.navigate(route.name);
    } else {
      router.navigate(route.name === 'index' ? '/' : `/${route.name}`);
    }
  };

  return (
    <View
      style={[
        styles.tabBarWrap,
        {
          backgroundColor: theme.card,
          borderTopColor: theme.border,
          paddingBottom: Math.max(8, insets.bottom),
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabScrollContent}
      >
        {state.routes.map((route, index) => {
          const meta = NAV_ROUTES.find((r) => r.name === route.name) ?? {
            name: route.name,
            label: route.name,
            icon: Menu,
          };
          const Icon = meta.icon;
          const isFocused = state.index === index;
          const isVaultLocked =
            (route.name === 'savings' && !savingsUnlocked) ||
            (route.name === 'account' && !accountUnlocked);

          return (
            <Pressable
              key={route.key}
              onPress={() => handleTabPress(route, isFocused)}
              style={styles.tabBtn}
            >
              <View
                style={[
                  styles.tabIconPill,
                  isFocused && {
                    backgroundColor: theme.isDark
                      ? 'rgba(16, 185, 129, 0.2)'
                      : 'rgba(16, 185, 129, 0.14)',
                  },
                ]}
              >
                <Icon
                  size={18}
                  color={
                    isFocused
                      ? theme.isDark
                        ? '#34D399'
                        : '#059669'
                      : theme.textMuted
                  }
                />
                {isVaultLocked ? (
                  <View style={styles.lockBadge}>
                    <Lock size={9} color={theme.textMuted} />
                  </View>
                ) : null}
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.tabLabel,
                  {
                    color: isFocused ? theme.text : theme.textMuted,
                    fontWeight: isFocused ? '700' : '500',
                  },
                ]}
              >
                {meta.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

// === 3. Tab Navigator & Drawer Integration ===
// Simple Samajh: `<Tabs>` ke andar har `<Tabs.Screen name="..." />` isi folder ki `.js` file (jaise `index.js`, `goals.js`) ko ek tab banata hai.
export default function TabsLayout() {
  const { theme } = useFinance();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <Tabs
      screenOptions={{
        sceneStyle: { backgroundColor: theme.bg },
        header: ({ route }) => (
          <TopAppBar activeRouteName={route.name} onOpenMenu={() => setDrawerOpen(true)} />
        ),
      }}
      tabBar={(props) => (
        <>
          <CustomTabBar {...props} />
          <HamburgerDrawer
            visible={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            activeRoute={props.state.routes[props.state.index]?.name}
            onNavigate={(routeName) => {
              const target = props.state.routes.find((r) => r.name === routeName);
              if (target && typeof props.navigateToTab === 'function') {
                props.navigateToTab(target.key);
              } else if (props.navigation?.navigate) {
                props.navigation.navigate(routeName);
              } else {
                router.navigate(routeName === 'index' ? '/' : `/${routeName}`);
              }
            }}
          />
        </>
      )}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="goals" options={{ title: 'Goals' }} />
      <Tabs.Screen name="account" options={{ title: 'Account' }} />
      <Tabs.Screen name="savings" options={{ title: 'Savings' }} />
      <Tabs.Screen name="summary" options={{ title: 'Summary' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}

// === 4. Layout Chrome Styles ===
const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    gap: 8,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  menuBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRouteTitle: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  topDeductBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  topDeductText: {
    fontSize: 12,
    fontWeight: '700',
  },
  tabBarWrap: {
    borderTopWidth: 1,
    paddingTop: 6,
  },
  tabScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 6,
    justifyContent: 'space-around',
  },
  tabBtn: {
    minWidth: 58,
    paddingHorizontal: 6,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabIconPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    position: 'relative',
  },
  lockBadge: {
    position: 'absolute',
    top: 1,
    right: 3,
  },
  tabLabel: {
    fontSize: 10,
  },
});

/*
 * ============================================================================
 * IMPORTANT KEYWORDS & CONCEPTS (app/(tabs)/_layout.js)
 * ============================================================================
 * - Expo Router Route Group (`(tabs)`): Parentheses group routes into a shared tab layout without adding `(tabs)` to URL paths.
 * - `Tabs` & `Tabs.Screen`: Configures bottom-tab navigation and links each tab file (`index`, `goals`, etc.) to screen metadata.
 * - `CustomTabBar`: Overrides default tab bar with horizontal scrolling and live Vault lock badges for `Account` and `Savings`.
 * - `useSafeAreaInsets`: Reads dynamic notch and home-bar dimensions so fixed headers and docks never overlap OS chrome.
 * - Single-Source Route Registry (`NAV_ROUTES`): Imported from `src/constants/navigation.js` so tabs, header, and drawer never drift.
 * ============================================================================
 */
