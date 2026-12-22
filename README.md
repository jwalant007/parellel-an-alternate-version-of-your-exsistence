# Parallel: An alternate version of your existence

An AI-powered first-person life simulation game built as a **playable 3D web & Android (Capacitor) prototype** alongside **portable JSON schemas** and an **Unreal Engine 5.4+ C++ architecture blueprint**.

## Playable Scenarios
- **The New Kid** — Transfer student navigating Oakridge High with a full Day 1 → Day 120 Butterfly Effect arc.
- **Coaching Dreams: Spain** — Aspiring football coach at Valencia Coastal Academy pursuing a senior bench breakthrough.
- **First Day in College** — University independence, friendships, romance, academics, and startups at Westbridge University.
- **Custom Life Creator** — Build your own age, country, city, background, career, relationships, and ambitions.

## Key Features
- **3D First-Person World (Three.js)**: `WASD` movement, sprint, mouse-look & pointer-lock (plus mobile touch D-pad & drag-look), head-bob, first-person hands, animated doors, colliders, crosswalks, café patio, park lanterns, kickable ball, drivable car, dynamic day/night/golden-hour/rain/snow lighting.
- **Butterfly Effect Engine**: Short-term, long-term, and hidden consequence chains cascading from Day 1 through Day 120.
- **Persistent NPC Memory & Hybrid AI Dialogue**: Authored story beats + optional OpenAI / Gemini API integration + deterministic offline fallback + PG-13 guardrails.
- **Smartphone OS (9 Apps)**: Messages, Calls, Pulse Social, Calendar, Maps (fast travel), Camera (live 3D screenshot), Notes, Contacts (with shared memories), and Notifications.
- **PG-13 Romance & Relationships**: Affinity, trust, romance, compatibility, jealousy ripples, dates, hugs, kisses, reconciliation, and breakups.
- **Daily Routines, Unexpected Events, 10 Progression Stats, Wardrobe Shop, Multi-Slot Save/Load + JSON Export/Import**.
- **Android APK Support (Capacitor)** & **UE5.4+ C++ Blueprint** (`ue5-blueprint/`).

## Quick Start (Web)
```bash
npm install
npm run dev
```
Open `http://127.0.0.1:5173/`.

## Scripts
- `npm run dev` — Start development server
- `npm run typecheck` — TypeScript strict check
- `npm test` — Run Vitest simulation suite
- `npm run build` — Production build (`dist/`)

## Build Android APK (Capacitor)
```bash
npm run build
npx cap sync android
cd android && ./gradlew assembleDebug
```
Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## Controls
- **Desktop:** `WASD` move • `Shift` run • Drag / Double-click look • `E`/`F` interact • `C` sit/stand • `P` smartphone • `Esc` menu/save
- **Android:** On-screen D-pad to move • Drag 3D view to look • Tap `E` or prompt to interact
