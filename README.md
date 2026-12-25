# Shelter Finder 🏠

A full-stack, offline-first mobile application built to help people experiencing homelessness locate nearby shelters with free beds, view timings, rules, facilities, and contact numbers, launch GPS navigation, reach emergency help (`112` / `1913` / `108`), and **book beds instantly** (with **Name, Age, Native Place, and Gender**).

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React Native + Expo (SDK 58) + TypeScript |
| **Backend** | Python + FastAPI |
| **Database** | Supabase PostgreSQL (with atomic RPC functions & RLS) |
| **Authentication** | Supabase Auth (Email/Password JWT verified by FastAPI) |
| **API** | REST (`/api/v1/shelters`, `/api/v1/bookings`) |
| **Offline** | SQLite (`expo-sqlite`) local cache + mutation sync queue |
| **Git** | GitHub (+ GitHub Actions CI in `.github/workflows/ci.yml`) |
| **Build** | Expo EAS (`eas.json`: `development`, `preview`, `production`) |

---

## Architecture Overview

```
React Native + Expo + TypeScript
  ├── Offline SQLite Cache (expo-sqlite) & Sync Queue
  ├── Supabase Auth (Email/Password JWT session)
  └── REST Client (src/services/apiClient.ts)
          │
          ▼  HTTPS REST + Bearer JWT
Python + FastAPI Backend (backend/app/)
  ├── /api/v1/shelters  (Public read, Staff CRUD + bed steppers)
  └── /api/v1/bookings  (Atomic bed booking & cancellation)
          │
          ▼
Supabase PostgreSQL (supabase/schema.sql)
  ├── Tables: shelters, bookings
  ├── Atomic RPCs: book_shelter_bed(), cancel_shelter_booking()
  └── Row Level Security (RLS)
```

---

## Project Structure

```
├── App.tsx                         # Root providers & navigation
├── app.json                        # Expo app config & permissions
├── eas.json                        # Expo EAS Build profiles
├── package.json                    # Frontend dependencies
├── .env.example                    # Frontend env template
├── .github/workflows/ci.yml        # GitHub Actions CI (TS + FastAPI)
├── supabase/
│   ├── schema.sql                  # PostgreSQL schema, atomic RPCs & RLS
│   └── seed.sql                    # Sample Tamil Nadu & India shelters
├── backend/
│   ├── requirements.txt            # Python FastAPI dependencies
│   ├── Dockerfile                  # Container image for Render/Railway/Cloud Run
│   ├── .env.example                # Backend env template
│   └── app/
│       ├── main.py                 # FastAPI app & CORS
│       ├── config.py               # Pydantic settings
│       ├── database.py             # Supabase client
│       ├── auth.py                 # Supabase Auth JWT verification
│       ├── schemas.py              # Pydantic v2 request/response models
│       └── routers/
│           ├── shelters.py         # REST endpoints for shelters
│           └── bookings.py         # REST endpoints for bed bookings
├── web/index.html                  # Worldwide live OpenStreetMap web companion
└── src/
    ├── config/                     # appConfig.ts & supabaseConfig.ts
    ├── database/sqliteDb.ts        # Offline SQLite cache & sync queue
    ├── services/                   # apiClient, shelterService, bookingService, worldwidePlacesService
    ├── context/                    # AuthContext (Supabase Auth) & SheltersContext (GPS + Sync)
    ├── components/                 # ShelterCard, BookingModal, BedAvailabilityBadge, EmergencyFab
    ├── navigation/AppNavigator.tsx # Tabs: Shelters, Bookings, Map, Emergency, Admin
    └── screens/                    # List, Detail, Bookings, Map, Emergency, 3 Admin screens
```

---

## Quick Start

### 1. Set Up Supabase PostgreSQL & Auth
1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query** and run [`supabase/schema.sql`](./supabase/schema.sql).
3. Optionally run [`supabase/seed.sql`](./supabase/seed.sql) to populate sample Tamil Nadu shelters.
4. Go to **Authentication → Users → Add User** and create an admin email/password account.
5. Copy your **Project URL**, **anon public key**, and **service_role key** (keep `service_role` strictly on the backend!).

### 2. Run the Python FastAPI Backend
```bash
cd backend
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```
- Interactive REST API docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

### 3. Run the React Native + Expo Frontend
```bash
cp .env.example .env
# Set EXPO_PUBLIC_API_URL, EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_ANON_KEY
# (Or leave empty to test immediately in Offline SQLite Demo Mode!)

npm install
npx expo install --fix
npx expo start
```
- **App Flow (v2.1.0):** Branded Splash Screen → **Login / Sign-Up** (persistent local demo session) → **Home** (nearby shelters & bed booking), **History** (saved bookings), **Map**, **Emergency**, and **Profile** (edit details, Admin Dashboard for admins, Log Out).
- **Local Demo Member Login:** `user@shelterfinder.org` / `user1234`
- **Local Demo Admin Login:** `admin@shelterfinder.org` / `demo1234` (opens *Manage Shelters* from the **Profile** tab).

---

## REST API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/health` | Public | API health & Supabase status |
| `GET` | `/api/v1/shelters` | Public | List shelters (`search`, `category`, `open_only`) |
| `GET` | `/api/v1/shelters/{id}` | Public | Single shelter details |
| `POST` | `/api/v1/shelters` | Staff JWT | Create shelter |
| `PUT` | `/api/v1/shelters/{id}` | Staff JWT | Update shelter details |
| `PATCH` | `/api/v1/shelters/{id}/beds` | Staff JWT | Update available & total beds |
| `DELETE` | `/api/v1/shelters/{id}` | Staff JWT | Delete shelter |
| `POST` | `/api/v1/shelters/seed` | Staff JWT | Seed sample Tamil Nadu shelters |
| `GET` | `/api/v1/bookings` | Public | List bookings (`shelter_id`, `reference_code`) |
| `POST` | `/api/v1/bookings` | Public | Atomic bed booking (`guestName`, `age`, `nativePlace`, `gender`) |
| `POST` | `/api/v1/bookings/{id}/cancel` | Public | Atomic cancel + restore `+1` bed |
| `PATCH` | `/api/v1/bookings/{id}/status` | Staff JWT | Update status (`confirmed` / `checked_in` / `cancelled`) |

---

## GitHub Setup
Repository: `https://github.com/swetha26k24-commits/mobile-application`

```bash
git add .
git commit -m "Fix Android APK crashes and update Shelter Finder"
git push -u origin main
```
Push triggers [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) which runs **TypeScript typechecking** and **FastAPI syntax/import checks** automatically.

---

## Expo EAS Build
Project is linked to `@swethanallasamy/shelter-finder` (`projectId: 2a74fe14-ee4d-4182-97e1-cc44b27ee716`).

```bash
npm install -g eas-cli
eas login
# Preview Android APK
npm run build:android
# Production builds
npm run build:prod
```
