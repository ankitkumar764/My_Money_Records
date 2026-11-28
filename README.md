# 💰 MyMoney — Smart Personal Finance Tracker

> An offline-first personal finance & expense tracking app built with **React Native + Expo SDK 58**. Track your spending, manage savings goals, secure your data with biometric authentication, and get threshold notifications — all without internet.

---

## 📱 Download APK

[![Download APK](https://img.shields.io/badge/Download-APK-brightgreen?style=for-the-badge&logo=android)](https://expo.dev/artifacts/eas/A_cOZ50iOCqWpoqPopfYBXl71PZxPiUqbnkMj4U1Dv8.apk)

---

## ✨ Features

- 📊 **Dashboard** — Visual spending overview with charts
- 💸 **Expense Tracking** — Log and categorize daily expenses
- 🏦 **Account Management** — Track account balances
- 🎯 **Savings Goals** — Set and track financial goals
- 📅 **History** — Date-range spending ledger
- 📈 **Summary** — Monthly/weekly spending summaries
- 🔐 **Vault Lock** — Biometric (Face ID / Fingerprint) + SHA-256 PIN protection
- 🔔 **Notifications** — Local threshold spending alerts
- 🌙 **Dark Mode** — Auto dark/light theme support
- 📴 **Offline First** — Works fully without internet (SQLite local storage)

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| React Native + Expo SDK 58 | Cross-platform mobile framework |
| Expo Router (src/app) | File-based navigation |
| expo-sqlite | Local offline database |
| expo-local-authentication | Biometric authentication |
| expo-notifications | Local push notifications |
| AsyncStorage | Lightweight key-value storage |
| expo-sharing / expo-document-picker | Import & export data |
| lucide-react-native | Icons |

---

## 📂 Folder Structure

```text
mymoney__/
│
├── src/
│   ├── app/                    # Expo Router file-based navigation (root → "src/app")
│   │   ├── _layout.js          # Root providers, hydration guard, PIN gate, modals
│   │   └── (tabs)/
│   │       ├── _layout.js      # Top app bar, bottom tab bar & HamburgerDrawer
│   │       ├── index.js        # Home tab → HomeScreen.js
│   │       ├── account.js      # Account tab → AccountScreen.js
│   │       ├── goals.js        # Goals tab → GoalsScreen.js
│   │       ├── history.js      # History tab → HistoryScreen.js
│   │       ├── savings.js      # Savings tab → SavingsScreen.js
│   │       ├── settings.js     # Settings tab → SettingsScreen.js
│   │       └── summary.js      # Summary tab → SummaryScreen.js
│   │
│   ├── components/             # Reusable charts, gates, modals, navigation drawer, UI
│   ├── constants/              # Theme tokens, defaults & NAV_ROUTES registry
│   ├── context/                # FinanceContext.js (global ledger state & actions)
│   ├── hooks/                  # useFinance.js (context consumer hook)
│   ├── screens/                # 7 feature screens
│   ├── services/               # sqliteStorage.js, vaultAuth.js, notifications.js
│   ├── utils/                  # format.js & calculations.js
│   └── assets/                 # App icon, adaptive icon, splash screen, favicon
│
├── app.json                    # Expo config (expo-router root → "src/app")
├── eas.json                    # EAS Build config
├── package.json
├── tsconfig.json
├── babel.config.js
└── .gitignore
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Expo CLI
- Expo Go app on your phone

### Installation

```bash
# Clone the repo
git clone https://github.com/ankitkumar764/My_Money_Records.git

# Navigate to project
cd My_Money_Records

# Install dependencies
npm install

# Start the development server
npx expo start -c
```

Scan the QR code in **Expo Go** (Android / iOS) or press `a` to open in Android emulator.

---

## 📦 Build APK

```bash
# Install EAS CLI
npm install -g eas-cli

# Login to Expo
eas login

# Build APK
eas build --platform android --profile preview
```

---

## 🔐 Security Features

- **Biometric Authentication** — Face ID & Fingerprint unlock for vault
- **SHA-256 PIN Hashing** — PIN stored as salted hash, never plain text
- **Local-only Storage** — All data stays on device (no cloud sync)

---

## 🤝 Contributing

Pull requests are welcome! For major changes, please open an issue first.

---

## 📄 License

This project is for personal use. All rights reserved © 2024 Ankit Kumar.

---

<p align="center">Made with ❤️ using React Native & Expo</p>
