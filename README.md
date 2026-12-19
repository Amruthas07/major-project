# PregNutri AI

Personalized maternal nutrition companion for Indian pregnancies, built with React 19, Vite, Tailwind CSS, Express, Firebase Firestore, and Recharts.

> **Medical Disclaimer:** This app gives general guidance and does not replace your doctor. Your doctor's advice always overrides app estimates.

## Key Features
- **Single Source of Truth Pregnancy Stage Tracking:** Calculates exact gestational age (`Xw Yd`), trimester (`1–13`, `14–27`, `28+`), due-date countdown, calm past-due guidance (`40w 1d–40w 6d`), and urgent post-term prompts (`≥ 41w 0d`) from LMP, due date, or doctor-revised due date.
- **Window-Gated Daily Meal Tracking:** Meal check-ins are stored per calendar date (`YYYY-MM-DD`) in `Asia/Kolkata` timezone and reset automatically at `00:00`:
  - Breakfast: `6:00 AM – 10:00 AM`
  - Mid-Morning Snack: `10:00 AM – 12:00 PM`
  - Lunch: `12:00 PM – 3:00 PM`
  - Evening Snack: `4:00 PM – 7:00 PM`
  - Dinner: `7:00 PM – 10:00 PM`
  Slots show **Upcoming** (disabled) before their window, **Open now** inside the window, and **Missed** (with a **Log late** option) after the window.
- **State-Personalized Food Database:** Shows foods aligned with the mother's saved state (editable in Profile) and current trimester, with Pan-India fallback, exact filtered counts, and local verified photos (no AI-generated food images).
- **Single Food Photo Upload Location:** The dedicated **Food Scanner** page is the only place to upload or capture food photos for analysis and confirmation before logging.
- **Pregnancy Weight-Gain Tracker:** Uses IOM/NAM 2009 guidelines (singleton & twins) cross-referenced with ICMR-NIN 2020 across pre-pregnancy BMI categories, showing weekly weigh-in prompts, expected range for the current week, monthly trend chart vs recommended band, calm status guidance, and red-flag alerts.
- **Notification Centre & Quiet Hours:** Per-type toggles (weekly weigh-in, monthly summary, meal windows, hydration, separate iron-folic acid & calcium reminders, doctor visit/scan, due-date countdown) with overnight quiet hours (`22:00–06:00` IST).
- **Privacy & Data Control:** Explicit onboarding consent, JSON data export, local data wipe, and hardened owner-scoped `firestore.rules` (default-deny).

## Data Sources & Licences
- **IFCT 2017** — Indian Food Composition Tables, ICMR-National Institute of Nutrition, Hyderabad.
- **ICMR-NIN RDA (2020 / 2024)** — Nutrient Requirements & Dietary Guidelines for Indians.
- **IOM / NAM (2009)** — *Weight Gain During Pregnancy: Reexamining the Guidelines*.
- **WHO Maternal Care** — *Recommendations on Antenatal Care for a Positive Pregnancy Experience*.
- Local dish photographs in `/public/food-dataset/` include per-item attribution and licence fields in `/src/data/normalized_food_database.json`.

## Scripts & Verification
```bash
# Validate normalized food database (required fields, local photos, ±10% Atwater calorie check)
npx tsx scripts/validate_foods.ts

# Run core logic unit tests (timezone rollover, meal windows, stage math, BMI, weight gain, red flags, quiet hours)
npx tsx scripts/run_tests.ts

# Build & lint
npm run build
npm run lint
```

## Database Seed Export
- `/scripts/seed_datasets.sql` provides normalized PostgreSQL/SQL DDL and seed inserts for `foods` and `weight_gain_guidelines`.

## Notification Disclosure
Browser Web Notifications and in-app Notification Centre alerts work while the app is open in a browser tab. Background OS notifications when the app is completely closed require a push server and service worker, which are not enabled in this web preview.
