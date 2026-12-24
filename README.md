# Shelter Finder 🏠

A compassionate, easy-to-use **React Native (Expo)** + **Firebase** mobile app that helps people experiencing homelessness quickly locate nearby shelters with available beds, view essential details, launch GPS navigation, and reach emergency help in one tap. Includes a staff **Admin Dashboard** for live bed updates and shelter management.

---

## Features

- **Nearby Shelters List** — High-contrast, large-tap-target cards displaying live free bed counts, capacity bars, distance from GPS location, timings, facilities, and last-updated timestamp.
- **Smart Search & Filters** — Search by shelter name, street, neighborhood, or service (e.g. `meals`, `medical`, `women`). Filter by `Beds Open`, `24/7`, `Families`, `Women`, `Men`, `Youth`, `Meals`, and `Medical`. Sort by `Nearest` or `Most Beds`.
- **Interactive GPS Map** — Color-coded shelter markers (`Green` = Beds Open, `Amber` = Low Beds, `Red` = Full), `Beds Open Only` toggle, recenter button, and bottom preview card (gracefully degrades to a Google Maps launcher list on web).
- **One-Tap GPS Navigation & Calling** — Opens native Apple Maps / Google Maps walking directions and the phone dialer, plus a Share button to send shelter details via SMS or WhatsApp.
- **Emergency Help (SOS)** — Prominent floating SOS button and dedicated Emergency tab with:
  - One-tap call to `911` (customizable via `.env`)
  - Free 24/7 helplines (`211`, `988`, Domestic Violence, Youth Safeline, Poison Control)
  - Automatic **Nearest Open Shelter Now** card with direct GPS navigation
  - **Share My GPS Location** button
- **Admin Dashboard (Firebase Auth + Firestore)**
  - Real-time **`−` / `+`**, **`+5 Beds`**, **`Mark Full`**, and **`All Open`** bed availability steppers
  - Add, edit, hide/show, and delete shelters (name, category, address, lat/lng with **"Use My Current GPS"**, timings, facilities multi-select, rules list builder, and contact numbers)
  - One-tap **Seed Data** button to populate a fresh Firestore database with 7 sample shelters
- **Works Out of the Box (Demo Mode)** — If `.env` isn't filled in yet, the app automatically runs in local Demo Mode using `AsyncStorage` so you can explore every screen and test Admin edits right away.

---

## Project Structure

```
├── App.tsx                         # Root providers & navigation
├── app.json                        # Expo configuration & location permissions
├── firestore.rules                 # Cloud Firestore security rules
├── .env.example                    # Environment variables template
├── assets/icon.png                 # App icon
└── src/
    ├── config/firebaseConfig.ts    # Firebase JS SDK init + Demo Mode fallback
    ├── types/shelter.ts            # TypeScript interfaces & route params
    ├── constants/                  # Theme colors, facilities, emergency contacts
    ├── data/seedShelters.ts        # Realistic sample shelters
    ├── utils/                      # GPS distance, maps/call/share helpers, time
    ├── services/shelterService.ts  # Real-time Firestore CRUD + local fallback
    ├── context/                    # SheltersContext (GPS + live list) & AuthContext
    ├── components/                 # Reusable cards, badges, chips, FAB, search
    ├── navigation/AppNavigator.tsx # Bottom tabs + Shelters & Admin stacks
    └── screens/                    # 7 screens (List, Detail, Map, Emergency, 3 Admin)
```

---

## Quick Start

### 1. Prerequisites
- Install **Node.js LTS** (v20+ recommended): https://nodejs.org
- Install the **Expo Go** app on your Android or iOS phone to preview instantly.

### 2. Install Dependencies
```bash
npm install
npx expo install --fix
```
*(Running `npx expo install --fix` aligns patch versions cleanly with your installed Expo SDK.)*

### 3. Run the App
```bash
npx expo start
```
- Scan the QR code with **Expo Go** (iOS/Android), or press `a` (Android Emulator), `i` (iOS Simulator), or `w` (Web).

---

## Connecting Firebase (Live Cloud Sync)

The app works immediately in **Demo Mode**. To enable real-time multi-device updates with Firebase:

1. Create a project at [https://console.firebase.google.com](https://console.firebase.google.com).
2. Add a **Web App** inside your Firebase project and copy the config values.
3. Copy `.env.example` to `.env` and fill in your credentials:
   ```env
   EXPO_PUBLIC_FIREBASE_API_KEY=...
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=...
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=...
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
   EXPO_PUBLIC_FIREBASE_APP_ID=...
   ```
4. In Firebase Console:
   - Enable **Authentication → Sign-in method → Email/Password**, then create an admin account (e.g. `admin@yourorg.org`).
   - Create a **Cloud Firestore** database.
   - Deploy or paste the rules from [`firestore.rules`](./firestore.rules) into **Firestore → Rules** so the public can read shelters while only authenticated staff can edit them.
5. Restart Expo (`npx expo start -c`).
6. Open the **Admin** tab, sign in with your Firebase admin email/password, and tap **Seed Data** to populate sample shelters or add your real local shelters!

---

## Demo Admin Credentials (Before Firebase Is Connected)

- **Email:** `admin@shelterfinder.org`
- **Password:** `demo1234`

You can also tap **"Enter Demo Admin"** directly on the Admin Sign In screen.

---

## Customizing Emergency Numbers for Your Country

Update `.env` (optional):
```env
EXPO_PUBLIC_EMERGENCY_NUMBER=112
EXPO_PUBLIC_HELPLINE_NUMBER=1098
```
Additional helplines can be edited in [`src/constants/emergency.ts`](./src/constants/emergency.ts).
