import type { jsPDF as JsPDFInstance } from 'jspdf';
import { formatLocalizedLocalDate, getLocalDateStr } from './timezone_date';

export interface PdfDailyRow {
  dateStr: string;
  dayLabel: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  waterMl: number;
  mealsCount: number;
  hasData: boolean;
}

export interface PdfWeightEntry {
  date: string;
  weightKg: number;
  notes?: string;
}

export interface WeeklyReportPdfInput {
  language: string;
  reportTitle: string;
  periodLabel: string;
  startDateStr: string;
  endDateStr: string;
  motherName: string;
  stageSummary: string;
  dietPreference: string;
  location: string;
  totalDaysInPeriod: number;
  recordedDaysCount: number;
  totalMealsCount: number;
  nutritionStats: {
    avgCalories: number;
    avgProtein: number;
    avgCarbs: number;
    avgFat: number;
    avgFiber: number;
    avgIron: number;
    avgCalcium: number;
    avgFolate: number;
  } | null;
  rdaTargets: {
    calories: number;
    protein: number;
    iron: number;
    calcium: number;
    folate: number;
    waterMl: number;
  };
  waterStats: {
    avgL: string;
    recordedDays: number;
  } | null;
  dailyRows: PdfDailyRow[];
  weightRecords: PdfWeightEntry[];
  topFoods: [string, number][];
  labels: {
    generatedOn: string;
    mother: string;
    stage: string;
    diet: string;
    location: string;
    coverage: string;
    daysTracked: string;
    noDataTitle: string;
    noDataBody: string;
    summaryTitle: string;
    mealsLogged: string;
    avgCalories: string;
    avgProtein: string;
    avgWater: string;
    weightEntries: string;
    nutrientsTitle: string;
    nutrient: string;
    avgDaily: string;
    target: string;
    dailyTitle: string;
    date: string;
    meals: string;
    kcal: string;
    protein: string;
    carbs: string;
    fat: string;
    water: string;
    topFoodsTitle: string;
    weightsTitle: string;
    disclaimer: string;
    sources: string;
    noLogsMark: string;
    nutrientCalories?: string;
    nutrientProtein?: string;
    nutrientCarbs?: string;
    nutrientFat?: string;
    nutrientFibre?: string;
    nutrientIron?: string;
    nutrientCalcium?: string;
    nutrientFolate?: string;
  };
  regularFontBase64?: string;
  boldFontBase64?: string;
}

export interface GeneratedWeeklyPdf {
  doc: JsPDFInstance;
  blob: Blob;
  filename: string;
  embeddedKannadaFont: boolean;
}

let cachedRegularB64: string | null = null;
let cachedBoldB64: string | null = null;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...Array.from(slice));
  }
  return btoa(binary);
}

async function fetchFontAsBase64(url: string): Promise<string | null> {
  if (typeof fetch === 'undefined' || typeof btoa === 'undefined') return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('text/html')) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 10_000) return null;
    return arrayBufferToBase64(buf);
  } catch {
    return null;
  }
}

async function ensureKannadaFontsLoaded(
  input: WeeklyReportPdfInput
): Promise<{ regular: string | null; bold: string | null }> {
  if (input.regularFontBase64) {
    return {
      regular: input.regularFontBase64,
      bold: input.boldFontBase64 || input.regularFontBase64,
    };
  }
  if (!cachedRegularB64) {
    cachedRegularB64 = await fetchFontAsBase64('/fonts/NotoSansKannada-Regular.ttf');
  }
  if (!cachedBoldB64) {
    cachedBoldB64 = await fetchFontAsBase64('/fonts/NotoSansKannada-Bold.ttf');
  }
  return {
    regular: cachedRegularB64,
    bold: cachedBoldB64 || cachedRegularB64,
  };
}

function safePdfText(value: string | number | undefined | null): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\u00a0/g, ' ');
}

export async function generateWeeklyReportPdf(
  input: WeeklyReportPdfInput
): Promise<GeneratedWeeklyPdf> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const payloadContainsKannada =
    input.language === 'kn' ||
    /[\u0C80-\u0CFF]/.test(
      [
        input.reportTitle,
        input.periodLabel,
        input.motherName,
        input.stageSummary,
        input.dietPreference,
        input.location,
        input.labels.noDataTitle,
        input.labels.noDataBody,
        ...input.topFoods.map(([n]) => n)
      ].join(' ')
    );

  const { regular, bold } = payloadContainsKannada
    ? await ensureKannadaFontsLoaded(input)
    : { regular: null, bold: null };
  let embeddedKannadaFont = false;
  const FONT_FAMILY = 'NotoSansKannada';

  if (regular && payloadContainsKannada) {
    try {
      doc.addFileToVFS('NotoSansKannada-Regular.ttf', regular);
      doc.addFont('NotoSansKannada-Regular.ttf', FONT_FAMILY, 'normal', 'Identity-H');
      if (bold) {
        doc.addFileToVFS('NotoSansKannada-Bold.ttf', bold);
        doc.addFont('NotoSansKannada-Bold.ttf', FONT_FAMILY, 'bold', 'Identity-H');
      }
      embeddedKannadaFont = true;
    } catch {
      embeddedKannadaFont = false;
    }
  }

  const useFont = (weight: 'normal' | 'bold' = 'normal') => {
    if (embeddedKannadaFont) {
      doc.setFont(FONT_FAMILY, weight === 'bold' && bold ? 'bold' : 'normal');
    } else {
      doc.setFont('helvetica', weight);
    }
  };

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const drawFooter = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(187, 165, 143);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 16, pageWidth - margin, pageHeight - 16);

    useFont('normal');
    doc.setFontSize(7.5);
    doc.setTextColor(82, 61, 53);
    doc.text(safePdfText(input.labels.disclaimer), margin, pageHeight - 11.5, {
      maxWidth: contentWidth - 25,
    });
    doc.text(safePdfText(input.labels.sources), margin, pageHeight - 7);
    doc.text(`${pageNum} / ${totalPages}`, pageWidth - margin, pageHeight - 7, { align: 'right' });
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 22) {
      doc.addPage();
      y = margin;
    }
  };

  // Header Banner
  doc.setFillColor(34, 48, 48); // #223030
  doc.roundedRect(margin, y, contentWidth, 26, 3, 3, 'F');

  useFont('bold');
  doc.setFontSize(15);
  doc.setTextColor(239, 239, 233); // #EFEFE9
  doc.text('PregNutri AI', margin + 6, y + 9);

  useFont('bold');
  doc.setFontSize(10.5);
  doc.setTextColor(232, 217, 205); // #E8D9CD
  doc.text(safePdfText(input.reportTitle), margin + 6, y + 16);

  useFont('normal');
  doc.setFontSize(8.5);
  doc.setTextColor(200, 212, 206);
  doc.text(safePdfText(input.periodLabel), margin + 6, y + 22);

  const generatedLabel = `${input.labels.generatedOn}: ${formatLocalizedLocalDate(
    getLocalDateStr(new Date()),
    input.language
  )}`;
  doc.setFontSize(8);
  doc.text(safePdfText(generatedLabel), pageWidth - margin - 6, y + 9, { align: 'right' });

  y += 32;

  // Profile Summary Grid (multi-line wrap, zero truncation)
  const colW = contentWidth / 4;
  const profileCells = [
    { label: input.labels.mother, value: input.motherName || '—' },
    { label: input.labels.stage, value: input.stageSummary || '—' },
    { label: input.labels.diet, value: input.dietPreference || '—' },
    { label: input.labels.location, value: input.location || '—' },
  ];

  useFont('normal');
  doc.setFontSize(8.5);
  const wrappedValues = profileCells.map((cell) =>
    doc.splitTextToSize(safePdfText(cell.value), colW - 6) as string[]
  );
  const maxLines = Math.max(1, ...wrappedValues.map((lines) => lines.length));
  const profileBoxHeight = 14 + maxLines * 4.2 + 3;

  doc.setFillColor(246, 244, 239);
  doc.setDrawColor(187, 165, 143);
  doc.roundedRect(margin, y, contentWidth, profileBoxHeight, 2, 2, 'FD');

  profileCells.forEach((cell, idx) => {
    const cx = margin + 4 + idx * colW;
    useFont('bold');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 112, 102);
    doc.text(safePdfText(cell.label), cx, y + 6.5);
    useFont('normal');
    doc.setFontSize(8.5);
    doc.setTextColor(34, 48, 48);
    doc.text(wrappedValues[idx].length > 0 ? wrappedValues[idx] : ['—'], cx, y + 12.5);
  });

  y += profileBoxHeight + 6;

  // Coverage Strip
  doc.setFillColor(232, 217, 205);
  doc.roundedRect(margin, y, contentWidth, 10, 2, 2, 'F');
  useFont('bold');
  doc.setFontSize(8.5);
  doc.setTextColor(34, 48, 48);
  doc.text(
    safePdfText(
      `${input.labels.coverage}: ${input.recordedDaysCount} / ${input.totalDaysInPeriod} ${input.labels.daysTracked}`
    ),
    margin + 4,
    y + 6.5
  );
  y += 16;

  // Honest Empty State
  if (input.totalMealsCount === 0 && !input.waterStats && input.weightRecords.length === 0) {
    doc.setFillColor(255, 252, 245);
    doc.setDrawColor(187, 165, 143);
    doc.roundedRect(margin, y, contentWidth, 34, 2, 2, 'FD');
    useFont('bold');
    doc.setFontSize(11);
    doc.setTextColor(82, 61, 53);
    doc.text(safePdfText(input.labels.noDataTitle), margin + 6, y + 12);
    useFont('normal');
    doc.setFontSize(9.5);
    doc.setTextColor(60, 60, 56);
    doc.text(safePdfText(input.labels.noDataBody), margin + 6, y + 21, {
      maxWidth: contentWidth - 12,
    });
    y += 42;
  } else {
    // Summary Metrics Row
    useFont('bold');
    doc.setFontSize(10.5);
    doc.setTextColor(34, 48, 48);
    doc.text(safePdfText(input.labels.summaryTitle), margin, y);
    y += 5;

    const kpis = [
      { label: input.labels.mealsLogged, value: String(input.totalMealsCount) },
      {
        label: input.labels.avgCalories,
        value: input.nutritionStats ? `${input.nutritionStats.avgCalories} kcal` : '—',
      },
      {
        label: input.labels.avgProtein,
        value: input.nutritionStats ? `${input.nutritionStats.avgProtein} g` : '—',
      },
      {
        label: input.labels.avgWater,
        value: input.waterStats ? `${input.waterStats.avgL} L` : '—',
      },
      {
        label: input.labels.weightEntries,
        value:
          input.weightRecords.length > 0
            ? `${input.weightRecords[input.weightRecords.length - 1].weightKg} kg`
            : '—',
      },
    ];

    const kpiW = (contentWidth - 8) / 5;
    kpis.forEach((k, i) => {
      const kx = margin + i * (kpiW + 2);
      doc.setFillColor(246, 244, 239);
      doc.setDrawColor(210, 198, 184);
      doc.roundedRect(kx, y, kpiW, 16, 1.5, 1.5, 'FD');
      useFont('normal');
      doc.setFontSize(6.8);
      doc.setTextColor(95, 86, 78);
      doc.text(safePdfText(k.label), kx + 2.5, y + 5.5, { maxWidth: kpiW - 5 });
      useFont('bold');
      doc.setFontSize(10);
      doc.setTextColor(34, 48, 48);
      doc.text(safePdfText(k.value), kx + 2.5, y + 12.5);
    });

    y += 23;

    // Nutrient Averages Table (real meal logs only)
    if (input.nutritionStats) {
      ensureSpace(58);
      useFont('bold');
      doc.setFontSize(10.5);
      doc.setTextColor(34, 48, 48);
      doc.text(safePdfText(input.labels.nutrientsTitle), margin, y);
      y += 4;

      doc.setFillColor(34, 48, 48);
      doc.rect(margin, y, contentWidth, 7, 'F');
      useFont('bold');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text(safePdfText(input.labels.nutrient), margin + 3, y + 4.8);
      doc.text(safePdfText(input.labels.avgDaily), margin + contentWidth * 0.5, y + 4.8);
      doc.text(safePdfText(input.labels.target), margin + contentWidth * 0.78, y + 4.8);
      y += 7;

      const nutrientRows = [
        [input.labels.nutrientCalories || 'Calories (kcal)', String(input.nutritionStats.avgCalories), String(input.rdaTargets.calories)],
        [input.labels.nutrientProtein || 'Protein (g)', String(input.nutritionStats.avgProtein), String(input.rdaTargets.protein)],
        [input.labels.nutrientCarbs || 'Carbohydrates (g)', String(input.nutritionStats.avgCarbs), '—'],
        [input.labels.nutrientFat || 'Fat (g)', String(input.nutritionStats.avgFat), '—'],
        [input.labels.nutrientFibre || 'Dietary Fibre (g)', String(input.nutritionStats.avgFiber), '—'],
        [input.labels.nutrientIron || 'Iron (mg)', String(input.nutritionStats.avgIron), String(input.rdaTargets.iron)],
        [input.labels.nutrientCalcium || 'Calcium (mg)', String(input.nutritionStats.avgCalcium), String(input.rdaTargets.calcium)],
        [input.labels.nutrientFolate || 'Folate (mcg)', String(input.nutritionStats.avgFolate), String(input.rdaTargets.folate)],
      ];

      nutrientRows.forEach((row, idx) => {
        ensureSpace(7);
        if (idx % 2 === 1) {
          doc.setFillColor(246, 244, 239);
          doc.rect(margin, y, contentWidth, 6.2, 'F');
        }
        useFont('normal');
        doc.setFontSize(8.2);
        doc.setTextColor(34, 48, 48);
        doc.text(safePdfText(row[0]), margin + 3, y + 4.3);
        doc.text(safePdfText(row[1]), margin + contentWidth * 0.5, y + 4.3);
        doc.text(safePdfText(row[2]), margin + contentWidth * 0.78, y + 4.3);
        y += 6.2;
      });

      y += 6;
    }

    // Daily Activity Table
    if (input.dailyRows.length > 0) {
      ensureSpace(24);
      useFont('bold');
      doc.setFontSize(10.5);
      doc.setTextColor(34, 48, 48);
      doc.text(safePdfText(input.labels.dailyTitle), margin, y);
      y += 4;

      const cols = [
        { key: input.labels.date, x: margin + 2 },
        { key: input.labels.meals, x: margin + 58 },
        { key: input.labels.kcal, x: margin + 75 },
        { key: input.labels.protein, x: margin + 96 },
        { key: input.labels.carbs, x: margin + 118 },
        { key: input.labels.fat, x: margin + 140 },
        { key: input.labels.water, x: margin + 159 },
      ];

      doc.setFillColor(82, 61, 53);
      doc.rect(margin, y, contentWidth, 7, 'F');
      useFont('bold');
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      cols.forEach((c) => doc.text(safePdfText(c.key), c.x, y + 4.8));
      y += 7;

      input.dailyRows.forEach((row, idx) => {
        ensureSpace(7);
        if (idx % 2 === 1) {
          doc.setFillColor(246, 244, 239);
          doc.rect(margin, y, contentWidth, 6.2, 'F');
        }
        useFont('normal');
        doc.setFontSize(7.8);
        doc.setTextColor(row.hasData ? 34 : 130, row.hasData ? 48 : 130, row.hasData ? 48 : 126);
        doc.text(safePdfText(`${row.dateStr} (${row.dayLabel})`), cols[0].x, y + 4.3);
        doc.text(row.mealsCount > 0 ? String(row.mealsCount) : '—', cols[1].x, y + 4.3);
        doc.text(row.mealsCount > 0 ? String(row.calories) : '—', cols[2].x, y + 4.3);
        doc.text(row.mealsCount > 0 ? `${row.protein}g` : '—', cols[3].x, y + 4.3);
        doc.text(row.mealsCount > 0 ? `${row.carbs}g` : '—', cols[4].x, y + 4.3);
        doc.text(row.mealsCount > 0 ? `${row.fat}g` : '—', cols[5].x, y + 4.3);
        doc.text(row.waterMl > 0 ? `${row.waterMl} ml` : '—', cols[6].x, y + 4.3);
        y += 6.2;
      });

      y += 6;
    }

    // Top Consumed Foods
    if (input.topFoods.length > 0) {
      ensureSpace(22);
      useFont('bold');
      doc.setFontSize(10.5);
      doc.setTextColor(34, 48, 48);
      doc.text(safePdfText(input.labels.topFoodsTitle), margin, y);
      y += 5;

      useFont('normal');
      doc.setFontSize(8.5);
      doc.setTextColor(52, 58, 56);
      const topText = input.topFoods.map(([name, count]) => `${name} (${count}x)`).join('  •  ');
      const wrapped = doc.splitTextToSize(safePdfText(topText), contentWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.5 + 4;
    }

    // Weight Records
    if (input.weightRecords.length > 0) {
      ensureSpace(20);
      useFont('bold');
      doc.setFontSize(10.5);
      doc.setTextColor(34, 48, 48);
      doc.text(safePdfText(input.labels.weightsTitle), margin, y);
      y += 5;

      input.weightRecords.slice(-10).forEach((w) => {
        ensureSpace(6);
        useFont('normal');
        doc.setFontSize(8.5);
        doc.setTextColor(34, 48, 48);
        doc.text(
          safePdfText(`${w.date}: ${w.weightKg} kg${w.notes ? ` — ${w.notes}` : ''}`),
          margin + 2,
          y
        );
        y += 5;
      });
    }
  }

  // Footers on every page
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    drawFooter(p, totalPages);
  }

  const safeStart = input.startDateStr.replace(/[^0-9-]/g, '') || 'report';
  const safeEnd = input.endDateStr.replace(/[^0-9-]/g, '') || 'end';
  const safeLang = input.language.replace(/[^a-z]/gi, '').toLowerCase() || 'en';
  const filename = `PregNutri-Report-${safeStart}-to-${safeEnd}-${safeLang}.pdf`;

  const blob = doc.output('blob');
  return { doc, blob, filename, embeddedKannadaFont };
}

export function triggerPdfDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener noreferrer';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function sharePdfFile(
  blob: Blob,
  filename: string,
  title: string,
  text: string
): Promise<'shared' | 'unsupported' | 'cancelled' | 'error'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    const file = new File([blob], filename, { type: 'application/pdf' });
    if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
      return 'unsupported';
    }
    await navigator.share({ title, text, files: [file] });
    return 'shared';
  } catch (err: any) {
    if (err?.name === 'AbortError') return 'cancelled';
    return 'error';
  }
}
