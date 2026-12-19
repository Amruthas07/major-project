# Changelog

## 2026-12-18 — Maternal Personalisation, Accuracy & Safety Upgrade

### Removed / Simplified
- Removed `"Strict 6 regions isolation"`, `"Prioritize <State> Cuisines"` button, and `"All Indian Foods / Foods from your area"` toggle from Food Database. Foods now follow the user's saved state (editable in Profile) with Pan-India fallback.
- Removed `"Verified ICMR-NIN & Kaggle"` header badge; data sources are now presented via a concise `"Sources"` modal in the footer and food details.
- Removed all `MaternalFood3DVisual` / AI-generated food visual usages from Dashboard and Meal Planner.

### Fixed
- **Date-scoped Meal Check-ins:** Check-ins are now keyed by `YYYY-MM-DD` in `Asia/Kolkata`, reset at midnight, and gated by meal time windows (`Upcoming` before window, `Open now` inside window, `Missed` with `Log late` after window).
- **Distinct Meal Slots:** Fixed duplicate Dinner & Evening Snack food assignments across all 6 regional 7-day templates with unique IDs per slot.
- **Macro Consistency:** Computed **Planned** vs **Consumed** totals from real item values only (no fabricated macros).
- **Pregnancy Term Status:** Added exact gestational age (`39w 6d`), `"Full term"` (`37w 0d–39w 6d`), `"Due today"` (`40w 0d`), calm past-due guidance (`40w 1d–40w 6d`), and urgent post-term warning (`>= 41w 0d`). Eliminated `"Completed 40 weeks"` + `"Overdue"` collision.
- **Exact Food Counts & Default Trimester Filter:** Food Database defaults to current trimester (with `"View other trimesters"` link) and displays exact filtered array length.

### Added
- **Normalized Food Dataset & Validator:** Added `src/data/normalized_food_database.json`, `scripts/validate_foods.ts` (±10% Atwater energy check + photo existence check), and `scripts/seed_datasets.sql`.
- **Onboarding & Privacy Controls:** Extended `UserProfile` & `firebase-blueprint.json` with scan-confirmed due date, obstetric history (`gravida`, `para`, `miscarriages`, `livingChildren`), live pre-pregnancy BMI readout, `Eggetarian` diet option, explicit consent metadata, JSON data export, and confirmed local data deletion.
- **Hardened Firestore Rules:** Rewrote `firestore.rules` with global default-deny and strict owner-scoped permissions.
- **Weight-Gain Tracker:** Added `src/data/weight_gain_guidelines.ts` (IOM/NAM 2009 + ICMR-NIN 2020, singleton & twins), `src/utils/weight_tracker_engine.ts`, and `src/components/WeightTrackerCard.tsx` (weekly weigh-in prompt, monthly trend chart vs recommended band, calm status guidance, and urgent red-flag alerts).
- **Notification Centre:** Extended `src/services/notification_service.ts` with overnight quiet hours (`22:00–06:00` IST) and smart reminder generation; added `src/components/NotificationCentre.tsx` wired to the header bell button with honest web push disclosure.
- **Home Priority Layout & Footer:** Reordered Dashboard to (1) today's meal windows status, (2) weekly weight check, (3) pregnancy week & due date, (4) today's nutrition vs target; added plain medical disclaimer and `"Sources"` modal in the global footer.
- **Unit Tests:** Added `scripts/run_tests.ts` covering timezone rollover, meal windows, pregnancy stage status, BMI, weight-gain ranges, red-flag detection, and quiet hours.
