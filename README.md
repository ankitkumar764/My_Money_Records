# MyMoney — Smart Money Ledger (Expo SDK 58 · Pure JavaScript)

Offline-first personal finance & date-range spending ledger built with **React Native + Expo SDK 58**, **Expo Router (`src/app`)**, **SQLite (`expo-sqlite`)**, **AsyncStorage**, **Biometric & Salted SHA-256 Vault Lock**, and **local threshold notifications**.

## Folder Structure

```text
mymoney_/
│
├── src/
│   ├── app/                    # Expo Router file-based navigation (root → "src/app")
│   │   ├── _layout.js          # Root providers, hydration guard, optional PIN gate, modals
│   │   └── (tabs)/
│   │       ├── _layout.js      # Top app bar, bottom tab bar, & HamburgerDrawer
│   │       ├── index.js        # Home tab -> screens/HomeScreen.js
│   │       ├── account.js      # Account tab -> screens/AccountScreen.js
│   │       ├── goals.js        # Goals tab -> screens/GoalsScreen.js
│   │       ├── history.js      # History tab -> screens/HistoryScreen.js
│   │       ├── savings.js      # Savings tab -> screens/SavingsScreen.js
│   │       ├── settings.js     # Settings tab -> screens/SettingsScreen.js
│   │       └── summary.js      # Summary tab -> screens/SummaryScreen.js
│   │
│   ├── components/             # Reusable charts, gates, modals, navigation drawer, UI
│   ├── constants/              # Theme tokens, defaults, & NAV_ROUTES registry
│   ├── context/                # FinanceContext.js (global ledger state & actions)
│   ├── hooks/                  # useFinance.js (context consumer hook)
│   ├── screens/                # 7 feature screens
│   ├── services/               # sqliteStorage.js, vaultAuth.js, notifications.js
│   ├── utils/                  # format.js & calculations.js
│   └── assets/                 # App icon, adaptive icon, splash screen, favicon
│
├── app.json                    # Expo config (expo-router root → "src/app")
├── package.json
├── tsconfig.json
├── babel.config.js
├── eslint.config.js
├── .gitignore
└── README.md
```

## Quick Start

```bash
npm install
npx expo start -c
```

Scan the QR code in Expo Go (Android / iOS) or press `a` / `i` to open in an emulator/simulator.
