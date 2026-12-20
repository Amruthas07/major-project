/**
 * Authoritative Pregnancy Weight-Gain Guidelines
 * Primary source: IOM / National Academies of Medicine (NAM) 2009
 * Cross-checked against ICMR-NIN 2020 Nutrient Requirements for Indians
 *
 * All weights in kilograms (kg).
 */

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';
export type PregnancyPlurality = 'singleton' | 'twins' | 'multiple';

export interface WeightGainGuideline {
  id: string;
  bmiCategory: BmiCategory;
  bmiLabel: string;
  bmiRangeLabel: string;
  minBmi: number;
  maxBmi: number | null;
  plurality: 'singleton' | 'twins';
  /** Expected total gain by Week 13 (1st trimester) in kg */
  firstTrimesterMinKg: number;
  firstTrimesterMaxKg: number;
  /** Weekly gain rate from Week 14 to Week 40 (2nd & 3rd trimester) in kg/week */
  weeklyGainMinKg: number;
  weeklyGainMaxKg: number;
  /** Mean weekly gain (IOM 2009) in kg/week when published */
  weeklyGainMeanKg?: number;
  /** True when the original IOM 2009 guideline does not publish a numeric range */
  askYourDoctor?: boolean;
  /** Total recommended pregnancy weight gain at 40 weeks in kg */
  totalGainMinKg: number;
  totalGainMaxKg: number;
  /** Indian-context note for BMI & maternal nutrition */
  clinicalNote: string;
  sourceName: string;
  sourceUrl: string;
}

export const WEIGHT_GAIN_GUIDELINES: WeightGainGuideline[] = [
  {
    id: 'iom-2009-singleton-underweight',
    bmiCategory: 'underweight',
    bmiLabel: 'Underweight',
    bmiRangeLabel: 'BMI < 18.5',
    minBmi: 0,
    maxBmi: 18.5,
    plurality: 'singleton',
    firstTrimesterMinKg: 0.5,
    firstTrimesterMaxKg: 2.0,
    weeklyGainMinKg: 0.44,
    weeklyGainMaxKg: 0.58,
    weeklyGainMeanKg: 0.51,
    totalGainMinKg: 12.5,
    totalGainMaxKg: 18.0,
    clinicalNote: 'Focus on calorie-dense, nutrient-rich home meals (dal, ragi, milk, nuts, eggs/fish if non-veg) and regular prenatal follow-up. Your doctor’s advice overrides the app.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-singleton-normal',
    bmiCategory: 'normal',
    bmiLabel: 'Normal weight',
    bmiRangeLabel: 'BMI 18.5 – 24.9',
    minBmi: 18.5,
    maxBmi: 25.0,
    plurality: 'singleton',
    firstTrimesterMinKg: 0.5,
    firstTrimesterMaxKg: 2.0,
    weeklyGainMinKg: 0.35,
    weeklyGainMaxKg: 0.50,
    weeklyGainMeanKg: 0.42,
    totalGainMinKg: 11.5,
    totalGainMaxKg: 16.0,
    clinicalNote: 'Steady, gradual gain supports healthy fetal growth. Balance whole grains, dals, vegetables, dairy/protein, and daily gentle movement. Your doctor’s advice overrides the app.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-singleton-overweight',
    bmiCategory: 'overweight',
    bmiLabel: 'Overweight',
    bmiRangeLabel: 'BMI 25.0 – 29.9',
    minBmi: 25.0,
    maxBmi: 30.0,
    plurality: 'singleton',
    firstTrimesterMinKg: 0.5,
    firstTrimesterMaxKg: 2.0,
    weeklyGainMinKg: 0.23,
    weeklyGainMaxKg: 0.33,
    weeklyGainMeanKg: 0.28,
    totalGainMinKg: 7.0,
    totalGainMaxKg: 11.5,
    clinicalNote: 'Never diet for weight loss in pregnancy. Prioritise fibre, protein, vegetables, and steady blood-sugar meals as advised by your doctor.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-singleton-obese',
    bmiCategory: 'obese',
    bmiLabel: 'Obese',
    bmiRangeLabel: 'BMI ≥ 30.0',
    minBmi: 30.0,
    maxBmi: null,
    plurality: 'singleton',
    firstTrimesterMinKg: 0.5,
    firstTrimesterMaxKg: 2.0,
    weeklyGainMinKg: 0.17,
    weeklyGainMaxKg: 0.27,
    weeklyGainMeanKg: 0.22,
    totalGainMinKg: 5.0,
    totalGainMaxKg: 9.0,
    clinicalNote: 'Do not restrict essential nutrients or skip meals. Work closely with your obstetrician for personalised weight and blood-sugar targets.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-twins-underweight',
    bmiCategory: 'underweight',
    bmiLabel: 'Underweight (Twins)',
    bmiRangeLabel: 'BMI < 18.5',
    minBmi: 0,
    maxBmi: 18.5,
    plurality: 'twins',
    firstTrimesterMinKg: 0,
    firstTrimesterMaxKg: 0,
    weeklyGainMinKg: 0,
    weeklyGainMaxKg: 0,
    totalGainMinKg: 0,
    totalGainMaxKg: 0,
    askYourDoctor: true,
    clinicalNote: 'Ask your doctor: IOM 2009 does not publish a numeric weight-gain range for underweight twin pregnancies. Follow your obstetrician’s personalised target.',
    sourceName: 'IOM / National Academies of Medicine (2009) — insufficient data for underweight twins',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-twins-normal',
    bmiCategory: 'normal',
    bmiLabel: 'Normal weight (Twins)',
    bmiRangeLabel: 'BMI 18.5 – 24.9',
    minBmi: 18.5,
    maxBmi: 25.0,
    plurality: 'twins',
    firstTrimesterMinKg: 1.0,
    firstTrimesterMaxKg: 2.5,
    weeklyGainMinKg: 0.58,
    weeklyGainMaxKg: 0.78,
    totalGainMinKg: 17.0,
    totalGainMaxKg: 25.0,
    clinicalNote: 'Steady early gain in twin pregnancy helps reduce preterm birth risk. Regular scans and nutrition reviews are recommended.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-twins-overweight',
    bmiCategory: 'overweight',
    bmiLabel: 'Overweight (Twins)',
    bmiRangeLabel: 'BMI 25.0 – 29.9',
    minBmi: 25.0,
    maxBmi: 30.0,
    plurality: 'twins',
    firstTrimesterMinKg: 1.0,
    firstTrimesterMaxKg: 2.5,
    weeklyGainMinKg: 0.45,
    weeklyGainMaxKg: 0.68,
    totalGainMinKg: 14.0,
    totalGainMaxKg: 23.0,
    clinicalNote: 'Focus on nutrient-dense meals with plenty of protein, iron, and calcium under obstetrician guidance.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  },
  {
    id: 'iom-2009-twins-obese',
    bmiCategory: 'obese',
    bmiLabel: 'Obese (Twins)',
    bmiRangeLabel: 'BMI ≥ 30.0',
    minBmi: 30.0,
    maxBmi: null,
    plurality: 'twins',
    firstTrimesterMinKg: 1.0,
    firstTrimesterMaxKg: 2.0,
    weeklyGainMinKg: 0.35,
    weeklyGainMaxKg: 0.58,
    totalGainMinKg: 11.0,
    totalGainMaxKg: 19.0,
    clinicalNote: 'Your obstetrician will tailor weight-gain targets for twin pregnancy and monitor blood pressure and glucose closely.',
    sourceName: 'IOM / National Academies of Medicine (2009)',
    sourceUrl: 'https://www.ncbi.nlm.nih.gov/books/NBK32813/'
  }
];

export const RED_FLAG_SYMPTOMS = [
  { id: 'swelling_face_hands', label: 'Sudden swelling of face, hands, or feet' },
  { id: 'severe_headache', label: 'Severe headache that does not go away' },
  { id: 'blurred_vision', label: 'Blurred vision, spots, or flashing lights' },
  { id: 'upper_abdominal_pain', label: 'Pain in upper right or upper centre abdomen' },
  { id: 'reduced_fetal_movement', label: 'Noticeably reduced baby movements (after 28 weeks)' }
] as const;

export type RedFlagSymptomId = typeof RED_FLAG_SYMPTOMS[number]['id'];
