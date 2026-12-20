# Flagged Nutrition Values Report

Generated from `npx tsx scripts/validate_foods.ts` on 2026-12-19.

## Summary
- **Dataset:** `src/data/normalized_food_database.json`
- **Total entries validated:** 35
- **Atwater energy check errors (±10%):** 0
- **Unusually low/high single servings (`<30` or `>650` kcal):** None (0 flagged)
- **Validation exit code:** `0` (PASSED)

## Data Provenance (`method` field breakdown)
- `ifct_direct` (**5 items**): `ka_ragi_mudde`, `in_sliced_fruits`, `avoid_unpasteurised_milk`, `avoid_raw_papaya`, `avoid_raw_sprouts`
- `calculated_from_ingredients` (**30 items**): mixed cooked regional dishes calculated from ingredient compositions

## Foods Missing Verified Local Photos (9 items)
These items render cleanly with a text-only fallback (`VerifiedFoodImage.tsx`) with zero cross-dish photo substitution:
1. `ka_akki_rotti` — Akki Rotti (Rice Flatbread with Greens)
2. `ka_bisibele_bath` — Bisibele Bath (Lentil, Rice & Veg Stew)
3. `ka_hesaru_kaalu_usli` — Hesaru Kaalu Usli (Sprouted Moong Stir-Fry)
4. `ka_nuchinunde` — Nuchinunde (Steamed Lentil & Herb Dumplings)
5. `ka_ragi_malt` — Ragi Malt (Ambli with Milk)
6. `ka_jolada_rotti` — Jolada Rotti (Sorghum Flatbread with Dal)
7. `avoid_unpasteurised_milk` — Unpasteurised / Raw Milk & Soft Raw Cheese
8. `avoid_raw_papaya` — Raw / Unripe Papaya
9. `avoid_raw_sprouts` — Raw Uncooked Sprouts

## Follow-Up Note
- The remaining 26 items passed local file existence checks in `scripts/validate_foods.ts`. Continue adding licensed, real-photo verification metadata (`photo_verified: true` + source/license) as photos are audited.
