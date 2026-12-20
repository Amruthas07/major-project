import fs from 'node:fs';
import path from 'node:path';
import { translations } from '../src/i18n/translations';
import { lookupAll21Translation } from '../src/i18n/all_21_translations';

const SRC_DIR = path.resolve(process.cwd(), 'src');

function collectFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full, acc);
    } else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.endsWith('.d.ts')) {
      acc.push(full);
    }
  }
  return acc;
}

function extractUsedKeys(files: string[]): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  const tCallRegex = /\bt\(\s*['"]([a-zA-Z0-9_.\-\s:&/()]+)['"]/g;
  const dualTextRegex = /textKey=['"]([a-zA-Z0-9_.\-\s:&/()]+)['"]/g;

  for (const file of files) {
    const rel = path.relative(process.cwd(), file);
    const content = fs.readFileSync(file, 'utf8');
    let match: RegExpExecArray | null;

    while ((match = tCallRegex.exec(content)) !== null) {
      const key = match[1].trim();
      if (!key || key.length < 2) continue;
      if (!usage.has(key)) usage.set(key, []);
      if (!usage.get(key)!.includes(rel)) usage.get(key)!.push(rel);
    }

    while ((match = dualTextRegex.exec(content)) !== null) {
      const key = match[1].trim();
      if (!key || key.length < 2) continue;
      if (!usage.has(key)) usage.set(key, []);
      if (!usage.get(key)!.includes(rel)) usage.get(key)!.push(rel);
    }
  }
  return usage;
}

function hasKannadaTranslation(key: string): boolean {
  const direct = translations.kn?.[key];
  if (typeof direct === 'string' && direct.trim().length > 0) return true;
  const fromAll21 = lookupAll21Translation('kn', key);
  if (typeof fromAll21 === 'string' && fromAll21.trim().length > 0) return true;
  return false;
}

function hasEnglishTranslation(key: string): boolean {
  const direct = translations.en?.[key];
  if (typeof direct === 'string' && direct.trim().length > 0) return true;
  const fromAll21 = lookupAll21Translation('en', key);
  if (typeof fromAll21 === 'string' && fromAll21.trim().length > 0) return true;
  return false;
}

const files = collectFiles(SRC_DIR);
const usedKeys = extractUsedKeys(files);

const enDictKeys = Object.keys(translations.en || {});
const missingKnFromEnDict = enDictKeys.filter((k) => !hasKannadaTranslation(k));
const missingKnFromCode: { key: string; files: string[] }[] = [];
const missingEnFromCode: { key: string; files: string[] }[] = [];

for (const [key, refs] of usedKeys.entries()) {
  if (!hasKannadaTranslation(key)) missingKnFromCode.push({ key, files: refs });
  if (!hasEnglishTranslation(key)) missingEnFromCode.push({ key, files: refs });
}

const emptyKnValues = Object.entries(translations.kn || {})
  .filter(([, val]) => typeof val !== 'string' || val.trim().length === 0)
  .map(([key]) => key);

const asJson = process.argv.includes('--json');
const strict = process.argv.includes('--strict');

if (asJson) {
  console.log(
    JSON.stringify(
      {
        scannedFiles: files.length,
        totalUniqueKeysUsed: usedKeys.size,
        enDictKeys: enDictKeys.length,
        knDictKeys: Object.keys(translations.kn || {}).length,
        emptyKnValues,
        missingKnFromEnDict,
        missingKnFromCodeCount: missingKnFromCode.length,
        missingKnFromCode,
        missingEnFromCodeCount: missingEnFromCode.length,
      },
      null,
      2
    )
  );
} else {
  console.log(`i18n Missing-Key Report (scanned ${files.length} files, ${usedKeys.size} unique keys used)`);
  console.log(`  en dict keys: ${enDictKeys.length}`);
  console.log(`  kn dict keys: ${Object.keys(translations.kn || {}).length}`);
  console.log(`  Empty kn values: ${emptyKnValues.length}`);
  console.log(`  en dict keys missing in kn: ${missingKnFromEnDict.length}`);
  if (missingKnFromEnDict.length > 0) {
    missingKnFromEnDict.slice(0, 40).forEach((k) => console.log(`    - [en->kn] ${k}`));
  }
  console.log(`  Code keys missing in kn: ${missingKnFromCode.length}`);
  if (missingKnFromCode.length > 0) {
    missingKnFromCode.slice(0, 60).forEach((entry) => {
      console.log(`    - ${entry.key} (${entry.files.slice(0, 2).join(', ')})`);
    });
    if (missingKnFromCode.length > 60) {
      console.log(`    ... and ${missingKnFromCode.length - 60} more (use --json for full list)`);
    }
  }
}

if (strict && (emptyKnValues.length > 0 || missingKnFromEnDict.length > 0 || missingKnFromCode.length > 0)) {
  process.exit(1);
}
