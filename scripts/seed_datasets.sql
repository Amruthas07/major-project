-- ============================================================================
-- PregNutri AI — Normalized Seed SQL Export
-- Sources: IFCT 2017 (ICMR-NIN), ICMR-NIN Dietary Guidelines (2024),
--          IOM / National Academies of Medicine (2009) Weight-Gain Guidelines
-- ============================================================================

CREATE TABLE IF NOT EXISTS foods (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  local_name TEXT NOT NULL,
  language TEXT NOT NULL,
  states TEXT[] NOT NULL,
  districts TEXT[] NOT NULL DEFAULT '{}',
  meal_slots TEXT[] NOT NULL,
  trimester_suitability INTEGER[] NOT NULL,
  serving_size TEXT NOT NULL,
  calories NUMERIC(7,1) NOT NULL,
  protein_g NUMERIC(6,2) NOT NULL,
  carbs_g NUMERIC(6,2) NOT NULL,
  fat_g NUMERIC(6,2) NOT NULL,
  fiber_g NUMERIC(6,2) NOT NULL,
  iron_mg NUMERIC(6,2) NOT NULL,
  calcium_mg NUMERIC(7,2) NOT NULL,
  folate_mcg NUMERIC(7,2) NOT NULL,
  diet TEXT NOT NULL CHECK (diet IN ('Vegetarian', 'Eggetarian', 'Non-Vegetarian')),
  allergens TEXT[] NOT NULL DEFAULT '{}',
  safety TEXT NOT NULL CHECK (safety IN ('Safe', 'Safe in Moderation', 'Avoid')),
  safety_reason TEXT NOT NULL,
  recipe TEXT[] NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  image_path TEXT,
  image_attribution TEXT NOT NULL,
  image_license TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS weight_gain_guidelines (
  id TEXT PRIMARY KEY,
  bmi_category TEXT NOT NULL CHECK (bmi_category IN ('underweight', 'normal', 'overweight', 'obese')),
  bmi_label TEXT NOT NULL,
  min_bmi NUMERIC(4,1) NOT NULL,
  max_bmi NUMERIC(4,1),
  plurality TEXT NOT NULL CHECK (plurality IN ('singleton', 'twins')),
  first_trimester_min_kg NUMERIC(4,2) NOT NULL,
  first_trimester_max_kg NUMERIC(4,2) NOT NULL,
  weekly_gain_min_kg NUMERIC(4,2) NOT NULL,
  weekly_gain_max_kg NUMERIC(4,2) NOT NULL,
  total_gain_min_kg NUMERIC(4,2) NOT NULL,
  total_gain_max_kg NUMERIC(4,2) NOT NULL,
  clinical_note TEXT NOT NULL,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL
);

INSERT INTO weight_gain_guidelines VALUES
  ('iom-2009-singleton-underweight', 'underweight', 'Underweight', 0, 18.5, 'singleton', 0.5, 2.0, 0.44, 0.58, 12.5, 18.0, 'Focus on calorie-dense, nutrient-rich home meals and regular prenatal follow-up.', 'IOM / NAM (2009); ICMR-NIN (2020)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-singleton-normal', 'normal', 'Normal weight', 18.5, 25.0, 'singleton', 0.5, 2.0, 0.35, 0.50, 11.5, 16.0, 'Steady, gradual gain supports healthy fetal growth.', 'IOM / NAM (2009); ICMR-NIN (2020)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-singleton-overweight', 'overweight', 'Overweight', 25.0, 30.0, 'singleton', 0.5, 2.0, 0.23, 0.33, 7.0, 11.5, 'Never diet for weight loss in pregnancy; prioritise fibre and protein.', 'IOM / NAM (2009); ICMR-NIN (2020)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-singleton-obese', 'obese', 'Obese', 30.0, NULL, 'singleton', 0.5, 2.0, 0.17, 0.27, 5.0, 9.0, 'Work closely with your obstetrician for personalised weight and blood-sugar targets.', 'IOM / NAM (2009); ICMR-NIN (2020)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-twins-underweight', 'underweight', 'Underweight (Twins)', 0, 18.5, 'twins', 1.5, 3.0, 0.65, 0.85, 22.0, 28.0, 'Twin pregnancies require closer specialist monitoring.', 'IOM / NAM (2009)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-twins-normal', 'normal', 'Normal weight (Twins)', 18.5, 25.0, 'twins', 1.0, 2.5, 0.58, 0.78, 17.0, 25.0, 'Steady early gain in twin pregnancy helps reduce preterm birth risk.', 'IOM / NAM (2009)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-twins-overweight', 'overweight', 'Overweight (Twins)', 25.0, 30.0, 'twins', 1.0, 2.5, 0.45, 0.68, 14.0, 23.0, 'Focus on nutrient-dense meals under obstetrician guidance.', 'IOM / NAM (2009)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'),
  ('iom-2009-twins-obese', 'obese', 'Obese (Twins)', 30.0, NULL, 'twins', 1.0, 2.0, 0.35, 0.58, 11.0, 19.0, 'Your obstetrician will tailor weight-gain targets for twin pregnancy.', 'IOM / NAM (2009)', 'https://www.ncbi.nlm.nih.gov/books/NBK32813/')
ON CONFLICT (id) DO NOTHING;

-- Note: Full JSON food records live in src/data/normalized_food_database.json
-- and are verified by: npx tsx scripts/validate_foods.ts
INSERT INTO foods (id, name, local_name, language, states, districts, meal_slots, trimester_suitability, serving_size, calories, protein_g, carbs_g, fat_g, fiber_g, iron_mg, calcium_mg, folate_mcg, diet, allergens, safety, safety_reason, recipe, source_name, source_url, image_path, image_attribution, image_license) VALUES
  ('ka_ragi_mudde', 'Ragi Mudde', 'ರಾಗಿ ಮುದ್ದೆ', 'kn', ARRAY['Karnataka','Andhra Pradesh','Tamil Nadu'], ARRAY['Mysuru','Mandya','Bengaluru Rural','Ramanagara','Tumakuru','Hassan'], ARRAY['Lunch','Dinner'], ARRAY[1,2,3], '2 medium balls (250g cooked)', 248, 5.5, 52.0, 2.0, 8.4, 2.9, 248, 26, 'Vegetarian', ARRAY[]::TEXT[], 'Safe', 'High in natural calcium, dietary fibre, and slow-release energy; pair with soppu saaru or dal.', ARRAY['Bring 2 cups water to a gentle boil with salt and ghee.','Sprinkle ragi flour while stirring continuously.','Cover and cook 6-8 min; shape into smooth balls.'], 'IFCT 2017 (ICMR-NIN) – Finger millet (Ragi)', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', '/food-dataset/ragi_mudde.jpg', 'PregNutri Local Verified Dataset', 'Project Verified Real Photo'),
  ('ka_akki_rotti', 'Akki Rotti (Rice Flatbread with Greens)', 'ಅಕ್ಕಿ ರೊಟ್ಟಿ', 'kn', ARRAY['Karnataka'], ARRAY['Mysuru','Kodagu','Hassan','Mandya','Bengaluru Rural'], ARRAY['Breakfast','Dinner'], ARRAY[1,2,3], '2 medium rottis (160g)', 286, 4.8, 51.0, 7.0, 3.2, 1.4, 48, 28, 'Vegetarian', ARRAY[]::TEXT[], 'Safe', 'Traditional Karnataka rice flatbread packed with carrot, onion, and dill/coriander leaves.', ARRAY['Combine rice flour with grated carrot, onion, dill leaves, cumin, salt.','Knead softly with warm water and cook on greased tawa.'], 'IFCT 2017 (ICMR-NIN) – Rice flour & vegetables', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', NULL, 'Placeholder', 'N/A'),
  ('ka_bisibele_bath', 'Bisibele Bath (Lentil, Rice & Veg Stew)', 'ಬಿಸಿಬೇಳೆ ಬಾತ್', 'kn', ARRAY['Karnataka'], ARRAY['Mysuru','Bengaluru Urban','Mandya','Tumakuru'], ARRAY['Lunch','Dinner'], ARRAY[1,2,3], '1 bowl (250g)', 318, 10.6, 50.0, 8.4, 6.8, 3.2, 76, 86, 'Vegetarian', ARRAY['Peanuts','Tree Nuts'], 'Safe', 'Complete one-bowl protein, fibre, and vegetable meal; keep spice mild if heartburn occurs.', ARRAY['Pressure cook rice, toor dal, beans, carrot, peas.','Simmer with mild spices, tamarind, and jaggery.'], 'IFCT 2017 (ICMR-NIN) – Rice, pigeon pea & vegetables', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', NULL, 'Placeholder', 'N/A'),
  ('ka_ragi_malt', 'Ragi Malt (Ambli with Milk)', 'ರಾಗಿ ಅಂಬಲಿ / ಮಾಲ್ಟ್', 'kn', ARRAY['Karnataka','Tamil Nadu','Andhra Pradesh','Telangana'], ARRAY['Mysuru','Mandya','Bengaluru Rural','Coimbatore','Salem'], ARRAY['Mid-Morning Snack','Evening Snack','Breakfast'], ARRAY[1,2,3], '1 tall glass (250ml)', 172, 6.4, 27.5, 4.0, 2.8, 1.4, 248, 18, 'Vegetarian', ARRAY['Dairy'], 'Safe', 'Cooling, calcium-rich beverage ideal for hydration and bone support.', ARRAY['Whisk 2 tbsp ragi flour into cold water.','Cook 6-8 min, stir in boiled pasteurised milk and cardamom.'], 'IFCT 2017 (ICMR-NIN) – Finger millet & cow milk', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', NULL, 'Placeholder', 'N/A'),
  ('ap_pesarattu', 'Pesarattu (Whole Green Gram Dosa)', 'పెసరట్టు', 'te', ARRAY['Andhra Pradesh','Telangana','Karnataka'], ARRAY['Vijayawada','Visakhapatnam','Guntur','Hyderabad','Mysuru'], ARRAY['Breakfast','Dinner'], ARRAY[1,2,3], '2 medium crepes (180g)', 248, 13.8, 35.0, 5.8, 7.6, 3.4, 68, 142, 'Vegetarian', ARRAY[]::TEXT[], 'Safe', 'Whole green gram is an excellent plant source of folate and protein.', ARRAY['Soak green moong overnight, grind with ginger and cumin.','Cook thinly on hot tawa with onion and minimal oil.'], 'IFCT 2017 (ICMR-NIN) – Green gram (whole)', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', '/food-dataset/pesarattu.jpg', 'PregNutri Local Verified Dataset', 'Project Verified Real Photo'),
  ('in_daal', 'Moong & Toor Dal Tadka', 'ಬೇಳೆ ಸಾರು / दाल तड़का', 'hi', ARRAY['Pan-India','Karnataka','Maharashtra','Uttar Pradesh','Gujarat','Tamil Nadu','Kerala','Andhra Pradesh','Telangana'], ARRAY['Mysuru','Bengaluru Urban','Mumbai','Pune','Hyderabad','Chennai'], ARRAY['Lunch','Dinner'], ARRAY[1,2,3], '1 medium bowl (180g)', 176, 9.8, 24.5, 4.3, 5.4, 2.4, 42, 98, 'Vegetarian', ARRAY[]::TEXT[], 'Safe', 'Core daily pregnancy protein and folate staple.', ARRAY['Pressure cook moong and toor dal with turmeric and tomato.','Finish with gentle ghee-cumin tadka.'], 'IFCT 2017 (ICMR-NIN) – Pigeon pea & green gram dal', 'https://www.nin.res.in/ebooks/IFCT2017.pdf', '/food-dataset/daal.jpg', 'PregNutri Local Verified Dataset', 'Project Verified Real Photo')
ON CONFLICT (id) DO NOTHING;
