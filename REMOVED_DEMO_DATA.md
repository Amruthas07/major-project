# Removed Demo & Fabricated Data Report

Generated: 2026-12-19

## Removed / Disabled Fake & Fabricated Data
1. **Plan-to-Log Leakage (`src/components/UserReportsView.tsx`)**
   - Removed the fallback block that converted completed `MealPlanner` items into fake `LoggedMealRecord` entries with fabricated macronutrients (`carbs = Math.round((calories * 0.55) / 4)`, etc.).
   - Reports now strictly read real user meal logs filtered by `isVisibleUserMealLog` and `local_date` (`Asia/Kolkata`).
2. **Hardcoded / Seeded Clinical Records (`src/context/AppContext.tsx`)**
   - Weight records, clinical reports, and medications/supplements initialize empty (`[]`) — zero seeded mock history.
3. **Auto-Generated / Bulk Meal Log Entries (`src/utils/food_log_migration.ts`)**
   - Non-destructive migration backs up and hides records matching `system_generated|auto|seed|demo` or bursts of `>= 3` meal entries created within 3 minutes.
4. **Fabricated Weekly/Daily Chart Numbers (`src/components/UserReportsView.tsx`, `src/utils/weekly_report_pdf.ts`)**
   - Missing days are rendered as `—` and excluded from averages (no zero-filling or guessed estimates).
   - When no meals/water/weight logs exist for a period, both the UI and generated PDF display an honest empty state.
5. **Unverified AI-Generated / Unlicensed Visuals**
   - Removed `/assets/aistudio/expectant_mother_clean.png` and `/assets/aistudio/auth_left_side.png` from `src/components/AuthModal.tsx` and replaced them with a marked licensed photo slot (`/public/images/login-pregnant-mother.jpg`) plus a warm gradient fallback and `/public/images/LOGIN_PHOTO_ATTRIBUTION.md`.
   - Removed `MaternalFood3DVisual` / AI-generated food images from Dashboard and Meal Planner.
6. **Hardcoded Dosage / Prescription Claims in Offline AI (`src/components/AskAiView.tsx`)**
   - Removed specific saffron strand dosage recommendations and supplement mentions from offline rule-based replies; replaced with general guidance pointing mothers to their doctor.

## Remaining Preview Reference (Not Seeded into User Data)
- `src/components/AuthModal.tsx` (`handleDemoLogin`) and `src/services/auth_service.ts` retain the opt-in preview credential (`demo@pregnutri.app` / `demo123`) behind the explicit demo button. Real Firebase Auth accounts and Firestore records never load demo data.
- `src/data/mockData.ts` retains only `INITIAL_USER_PROFILE` as an empty/default profile template shape for new signups.
