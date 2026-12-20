/**
 * npm run i18n:check
 *
 * Verifies:
 * 1. Every key in translations.en exists and is non-empty in translations.kn.
 * 2. Scans active TSX components for obvious untranslated t('key', 'fallback') keys missing in translations.kn.
 *
 * Fails with exit code 1 if any English dictionary key is missing or empty in Kannada.
 */
import fs from 'node:fs';
import path from 'node:path';
import { translations } from '../src/i18n/translations';

const en = translations.en || {};
const kn = translations.kn || {};

const missingInKn: string[] = [];
const emptyInKn: string[] = [];

for (const key of Object.keys(en)) {
  if (!(key in kn)) {
    missingInKn.push(key);
  } else if (!String(kn[key] || '').trim()) {
    emptyInKn.push(key);
  }
}

// Scan src/components for t('key', ...) usages whose keys are missing from kn
const componentsDir = path.resolve(process.cwd(), 'src/components');
const usedKeyMissingInKn = new Map<string, string[]>();

function walk(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full);
    } else if (entry.name.endsWith('.tsx')) {
      const content = fs.readFileSync(full, 'utf8');
      const rel = path.relative(process.cwd(), full);
      const regex = /\bt\(\s*'([a-zA-Z0-9_.-]+)'\s*(?:,\s*['"`][^'"`]*['"`])?\s*\)/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(content))) {
        const key = match[1];
        if (!kn[key]) {
          if (!usedKeyMissingInKn.has(key)) usedKeyMissingInKn.set(key, []);
          const files = usedKeyMissingInKn.get(key)!;
          if (!files.includes(rel)) files.push(rel);
        }
      }
    }
  }
}

walk(componentsDir);

console.log(`i18n:check — Dictionary keys: EN=${Object.keys(en).length}, KN=${Object.keys(kn).length}`);
console.log(`Missing EN->KN dictionary keys: ${missingInKn.length}`);
console.log(`Empty KN dictionary values: ${emptyInKn.length}`);
console.log(`Component t('key') references not yet in translations.kn: ${usedKeyMissingInKn.size}`);

if (missingInKn.length > 0) {
  console.error('\nMissing in translations.kn:');
  missingInKn.forEach((k) => console.error(`  - ${k}`));
}
if (emptyInKn.length > 0) {
  console.error('\nEmpty in translations.kn:');
  emptyInKn.forEach((k) => console.error(`  - ${k}`));
}
if (usedKeyMissingInKn.size > 0 && process.argv.includes('--verbose')) {
  console.log('\nComponent t(key) not yet in canonical translations.kn (may resolve via legacy UI_TRANSLATIONS):');
  for (const [k, files] of usedKeyMissingInKn.entries()) {
    console.log(`  - ${k} (${files.join(', ')})`);
  }
}

if (missingInKn.length > 0 || emptyInKn.length > 0) {
  process.exit(1);
}

console.log('\n✅ i18n:check PASSED — EN and KN canonical dictionaries are in full parity.');
