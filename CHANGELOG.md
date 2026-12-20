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

## 2026-12-19 — Safety Guardrails, Real Kannada PDF, Login Photo Slot & Full Verification

### Fixed
- **Food Dataset Validation:** Added honest `method` provenance (`ifct_direct` / `calculated_from_ingredients`) to all 35 items in `src/data/normalized_food_database.json`; `scripts/validate_foods.ts` exits `0`.
- **Report Data Integrity & Timezone:** Removed the remaining 3 `toISOString().split('T')[0]` calls in `UserReportsView.tsx` and eliminated the plan-item-to-log leak that fabricated macros for completed meal plan items.
- **Weekly Report PDF Download:** Replaced the broken `window.print()`-only button with real `jsPDF` Blob generation in `src/utils/weekly_report_pdf.ts`, embedding static `NotoSansKannada-Regular.ttf` and `NotoSansKannada-Bold.ttf` (`/public/fonts/`), with **Download PDF**, **Share**, and **Open in New Tab** (`<a target="_blank" rel="noreferrer noopener">`). Uses real logged data only with a clear empty state.
- **AI Safety Guardrails:** Applied `evaluateChatSafetyGuardrail` in `/api/chat`, `AiAssistantChatbot.tsx`, and `AskAiView.tsx` (urgent emergency/108/112 message for danger signs, refusal of diagnosis and medication dosages, verified dataset grounding, no dosage claims in offline rules). Compacted `#floating-ai-button` and increased `<main>` bottom padding so content is never covered.
- **Login Page Photo Slot:** Removed unverified `/assets/aistudio/expectant_mother_clean.png` and `auth_left_side.png` from `AuthModal.tsx`; added marked slot `/public/images/login-pregnant-mother.jpg`, bilingual Kannada & English alt text, warm gradient fallback, and `/public/images/LOGIN_PHOTO_ATTRIBUTION.md`.
- **Console Warnings & TypeScript Fixes:**
  - Fixed `GuardrailResult` property names (`responseText`, `flagType`) in `AskAiView.tsx`.
  - Fixed `MigratedMealRecord` `source` type conflict in `src/utils/food_log_migration.ts`.
  - Fixed `formatLocalizedLocalDate` receiving `Date` instead of `YYYY-MM-DD` string in `src/utils/weekly_report_pdf.ts`.
  - Added `minWidth={0}` to all 6 Recharts `<ResponsiveContainer>` charts (`ClinicalReportView.tsx`, `NutritionAnalyticsView.tsx`, `WeightTrackerCard.tsx`) to eliminate `-1` width/height warnings.
  - Replaced `alert()` and `confirm()` in `MealPlannerView.tsx` with inline notice banner and two-step confirmation UI.

### Added
- **Kannada Translations & Missing-Key Report:** Added `src/i18n/kn_extended.ts` (bringing `en`/`kn` dictionaries from 170 to 428 keys with 0 empty Kannada entries) and `scripts/i18n_missing_report.ts`.
- **Expanded Tests & Reports:** Extended `scripts/run_tests.ts` to cover `00:40 IST` logging & Today filter, plan-vs-log isolation, empty states, weight validation, AI guardrails, English & Kannada PDF generation, and i18n parity. Added `REMOVED_DEMO_DATA.md` and `FLAGGED_NUTRITION_VALUES.md`.

