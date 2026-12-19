/**
 * Authoritative Dataset Provenance & Licensing Registry for PregNutri AI
 * Documents standards, source organizations, URLs, licenses, and honest coverage notes.
 */

export interface DatasetProvenanceEntry {
  id: 'icmr_nin_2020' | 'ifct_2017' | 'indb' | 'open_food_facts';
  name: string;
  shortName: string;
  organization: string;
  year: string;
  url: string;
  license: string;
  scope: string;
  missingFieldsDisclosure: string;
}

export const DATASET_PROVENANCE_REGISTRY: Record<
  DatasetProvenanceEntry['id'],
  DatasetProvenanceEntry
> = {
  icmr_nin_2020: {
    id: 'icmr_nin_2020',
    name: 'Nutrient Requirements for Indians — Recommended Dietary Allowances (RDA) & EAR',
    shortName: 'ICMR-NIN 2020',
    organization: 'Indian Council of Medical Research – National Institute of Nutrition (Hyderabad)',
    year: '2020',
    url: 'https://www.nin.res.in/RDA_short_Report_2020.html',
    license: 'Public Health Reference Standard (Government of India)',
    scope: 'Maternal daily targets across 1st, 2nd, and 3rd trimesters (calories, protein, fat, fiber, iron, calcium, folate, iodine, hydration).',
    missingFieldsDisclosure: 'Individual medical conditions (e.g., GDM, hypertension, severe anemia, renal disease) require clinician-adjusted targets beyond population RDAs.'
  },
  ifct_2017: {
    id: 'ifct_2017',
    name: 'Indian Food Composition Tables (IFCT 2017)',
    shortName: 'IFCT 2017',
    organization: 'National Institute of Nutrition, ICMR (India)',
    year: '2017',
    url: 'https://www.nin.res.in/ebooks/IFCT2017.pdf',
    license: 'Public Scientific Reference (Attribution Required)',
    scope: 'Raw Indian ingredients, grains, millets, pulses, vegetables, greens, dairy, nuts, oils, and meats (per 100g edible portion).',
    missingFieldsDisclosure: 'Values are for raw/unprocessed ingredients. Cooked nutrient retention, salt, and added oils vary by recipe and household preparation.'
  },
  indb: {
    id: 'indb',
    name: 'Indian Nutrient Databank (INDB)',
    shortName: 'INDB',
    organization: 'Anuvaad / University of Edinburgh & Indian Nutrition Collaborators',
    year: '2024',
    url: 'https://www.indiannutrientdatabank.org/',
    license: 'Open Access Academic Dataset (CC BY 4.0)',
    scope: 'Standardized nutrient profiles for cooked regional Indian dishes and recipes derived from IFCT 2017.',
    missingFieldsDisclosure: 'Some regional dishes lack complete trace-mineral or vitamin profiles (e.g., biotin, selenium, choline, omega-3). Missing nutrients are stored as null and shown as "Not available" rather than estimated.'
  },
  open_food_facts: {
    id: 'open_food_facts',
    name: 'Open Food Facts Packaged Food Database',
    shortName: 'Open Food Facts',
    organization: 'Open Food Facts Community Contributors',
    year: 'Live API v2',
    url: 'https://world.openfoodfacts.org/',
    license: 'Open Database License (ODbL 1.0)',
    scope: 'Live barcode-indexed packaged foods, ingredient lists, allergens, Nutri-Score, and declared nutrition panels.',
    missingFieldsDisclosure: 'Community-submitted product entries may omit certain micronutrients (such as folate, vitamin D, or iron). Missing values are returned as null.'
  }
};

export const DATASET_PROVENANCE_LIST: DatasetProvenanceEntry[] = [
  DATASET_PROVENANCE_REGISTRY.icmr_nin_2020,
  DATASET_PROVENANCE_REGISTRY.ifct_2017,
  DATASET_PROVENANCE_REGISTRY.indb,
  DATASET_PROVENANCE_REGISTRY.open_food_facts
];

export function resolveFoodProvenanceId(dataSource?: string): DatasetProvenanceEntry['id'] {
  const s = (dataSource || '').toLowerCase();
  if (s.includes('open food facts') || s.includes('openfoodfacts')) return 'open_food_facts';
  if (s.includes('indb') || s.includes('nutrient databank')) return 'indb';
  if (s.includes('ifct')) return 'ifct_2017';
  return 'icmr_nin_2020';
}
