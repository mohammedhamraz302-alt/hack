# BODYVERSE

A local, simulated human digital twin that explains physiological cause and effect through sleep, activity, nutrition, stress, and screen time.

## Run locally

```bash
npm install
npm run setup
npm run dev
```

Open `http://localhost:5173`. The API runs at `http://localhost:4000`.

## Deploy a free Render demo

The repository includes a Render Blueprint (`render.yaml`) that builds the React client and runs
it together with the Express API. The free service uses an ephemeral SQLite database, so account
and health data can be lost when Render restarts or redeploys the service. Do not use this setup
for durable or sensitive production health records.

1. Push this project to a GitHub repository.
2. In Render, choose **New + > Blueprint**, connect the repository, and apply the `render.yaml`
   configuration.
3. Wait for the first deployment, then open the Render service URL.

Render generates `JWT_SECRET` for the service. The deployment runs Prisma migrations at startup.

Demo login:

- Email: `demo@bodyverse.app`
- Password: `demo1234`

## Architecture

```mermaid
flowchart LR
  UI[React 18 Dashboard] -->|Axios /api| API[Express API]
  API --> Engine[Pure Twin Rules Engine]
  Engine --> Snapshot[Twin Snapshot]
  API --> Prisma[Prisma ORM]
  Prisma --> SQLite[(SQLite)]
  API --> Insights[Insight Engine]
```

## Monorepo

- `client`: React, Zustand, Recharts, Framer Motion, Tailwind CSS
- `server`: Express, Zod, JWT, Prisma, Vitest
- `server/prisma/schema.prisma`: portable Prisma schema
- `server/src/services/twinEngine.js`: deterministic physiological rules

## Setup commands

| Command | Purpose |
|---|---|
| `npm install` | Install workspace dependencies |
| `npm run setup` | Migrate, generate Prisma, and seed the demo |
| `npm run dev` | Run API and web app concurrently |
| `npm test` | Run Vitest engine tests |
| `npm run build` | Build the React client |

## API

| Method | Route | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Current user |
| GET/PUT | `/api/profile` | Read/update profile |
| POST/GET | `/api/logs` | Save/list lifestyle logs |
| GET | `/api/logs/:date` | One daily log |
| GET | `/api/twin/today` | Latest twin snapshot |
| GET | `/api/twin/:date` | Snapshot for a date |
| GET | `/api/twin/timeline?days=14` | Timeline snapshots |
| POST | `/api/whatif` | Preview or save a What-If scenario |
| GET | `/api/whatif/saved` | Saved scenarios |
| GET | `/api/insights` | Computed insights |
| POST | `/api/demo/reset` | Reset the 14-day story |

## Rules engine

| Rule | Impact |
|---|---|
| R1 Sleep below 6h | Nervous -25 |
| R2 Sleep 7-9h and quality 7+ | Nervous +5 |
| R3 Screen time above 8h | Nervous -10 |
| R4 Caffeine above 300mg | Nervous -8 |
| R5 Focus 4h+ with good sleep | Nervous +5 |
| R6 Stress above 7 | Cardio -20 |
| R7 At least 8000 steps | Cardio +8 |
| R8 Sleep below 6h | Cardio -10 ripple |
| R9 Alcohol above 2 units | Cardio -12 |
| R10 Training with low protein/kg | Muscular -15 |
| R11 Training with protein and sleep | Muscular +10 |
| R12 Sitting above 8h | Skeletal -40 |
| R13 Under 3000 steps | Skeletal -10 |
| R14 Cardio training and stress/load | Respiratory +/- |
| R15 Bedtime, calories, water | Digestive +/- |

Cross-system ripples include prior low nervous recovery, sleep plus stress to cardio, and sedentary skeletal-to-muscular chains.

## 2-minute demo

1. Open the demo account.
2. Point out the 14-day recovery trend and glowing system twin.
3. Scrub the timeline to day 4 and call out the nervous, cardio, and skeletal scores.
4. Set sleep to 4h, sitting to 10h, and stress to 8. Save the day.
5. Click the heart, spine, and brain systems; explain the fired rule reasons.
6. Toggle External and show posture risk and energy aura.
7. Open Cause-effect to show the highlighted ripple chain.
8. Open What-if, change sleep and stress, run the simulation, and save the scenario.
9. Visit Insights and Timeline to show real computed patterns.

## Screenshots

Screenshots are intentionally not bundled; run the app and capture the dashboard, What-If, and Insights views for your hackathon deck.
