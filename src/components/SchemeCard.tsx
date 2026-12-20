import React from 'react';
import {
  IndianRupee,
  Landmark,
  IdCard,
  CreditCard,
  Smartphone,
  FileText,
  BookOpen,
  Utensils,
  Milk,
  Hospital,
  Baby,
  HeartHandshake,
  Target,
  Globe
} from 'lucide-react';
import { WelfareScheme } from '../types';
import { useLanguage } from '../services/language_service';
import { VoiceSchemeButton } from './VoiceButton';

export interface SchemeCardProps {
  scheme: WelfareScheme | {
    id?: string;
    scheme_id?: string;
    title: string;
    state?: string;
    badge_label?: string;
    badgeText?: string;
    badge_icon?: string;
    benefit_tag?: string;
    cashAssistance?: string;
    cashAmountHighlight?: string;
    benefit_summary?: string;
    official_portal_url?: string;
    officialPortalUrl?: string;
    portalUrl?: string;
    small_thumbnail_url?: string;
    thumbnail_url?: string;
    imageUrl?: string;
    image_url?: string;
    objective?: string;
    description?: string;
    eligibility_summary?: string;
    eligibility?: string;
    main_benefit?: string;
    mainBenefit?: string;
    benefits?: string;
    required_documents?: string[];
    requiredDocuments?: string[];
    documentsNeeded?: string[];
    category?: string;
    level?: string;
  };
}

interface IconSpec {
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  bgClass: string;
  labelKey: string;
  fallbackLabel: string;
}

const ICON_SPECS: Record<string, IconSpec> = {
  money: { Icon: IndianRupee, bgClass: 'bg-emerald-700 text-white border border-emerald-800', labelKey: 'schemeIcon.money', fallbackLabel: 'Cash benefit / Rupee' },
  phone: { Icon: Smartphone, bgClass: 'bg-indigo-700 text-white border border-indigo-800', labelKey: 'schemeIcon.phone', fallbackLabel: 'Mobile phone number' },
  bank: { Icon: Landmark, bgClass: 'bg-teal-700 text-white border border-teal-800', labelKey: 'schemeIcon.bank', fallbackLabel: 'Bank passbook / Account' },
  idCard: { Icon: IdCard, bgClass: 'bg-amber-600 text-white border border-amber-700', labelKey: 'schemeIcon.idCard', fallbackLabel: 'ID Card / Aadhaar' },
  rationCard: { Icon: CreditCard, bgClass: 'bg-sky-700 text-white border border-sky-800', labelKey: 'schemeIcon.rationCard', fallbackLabel: 'Ration / BPL card' },
  mcpCard: { Icon: BookOpen, bgClass: 'bg-pink-700 text-white border border-pink-800', labelKey: 'schemeIcon.mcpCard', fallbackLabel: 'Mother & Child (MCP) card' },
  milk: { Icon: Milk, bgClass: 'bg-cyan-700 text-white border border-cyan-800', labelKey: 'schemeIcon.milk', fallbackLabel: 'Milk / Nutrition' },
  food: { Icon: Utensils, bgClass: 'bg-orange-600 text-white border border-orange-700', labelKey: 'schemeIcon.food', fallbackLabel: 'Food / Meal nutrition' },
  hospital: { Icon: Hospital, bgClass: 'bg-blue-700 text-white border border-blue-800', labelKey: 'schemeIcon.hospital', fallbackLabel: 'Hospital / Delivery care' },
  women: { Icon: Baby, bgClass: 'bg-[#B93E33] text-white border border-[#962D24]', labelKey: 'schemeIcon.women', fallbackLabel: 'Pregnant women & mothers' },
  eligibility: { Icon: HeartHandshake, bgClass: 'bg-[#B93E33] text-white border border-[#962D24]', labelKey: 'schemeIcon.women', fallbackLabel: 'Pregnant women & mothers' },
  objective: { Icon: Target, bgClass: 'bg-amber-600 text-white border border-amber-700', labelKey: 'schemeIcon.objective', fallbackLabel: 'Scheme objective' },
  document: { Icon: FileText, bgClass: 'bg-[#1C4E86] text-white border border-[#143B68]', labelKey: 'schemeIcon.document', fallbackLabel: 'Document' }
};

function resolveDocumentIcon(text: string): IconSpec {
  const s = (text || '').toLowerCase();
  if (/(mobile|phone|number|sms|otp|ಮೊಬೈಲ್|ದೂರವಾಣಿ)/.test(s)) return ICON_SPECS.phone;
  if (/(passbook|bank|account|ifsc|ಪಾಸ್‌ಬುಕ್|ಪಾಸ್ ಬುಕ್|ಬ್ಯಾಂಕ್|ಖಾತೆ)/.test(s)) return ICON_SPECS.bank;
  if (/(ration|bpl|apl|antyodaya|rice card|food security|e-shram|job card|ಪಡಿತರ|ರೇಷನ್|ಅಂತ್ಯೋದಯ|ರೈಸ್ ಕಾರ್ಡ್|ಆಹಾರ ಭದ್ರತಾ|ಇ-ಶ್ರಮ್)/.test(s)) return ICON_SPECS.rationCard;
  if (/(aadhaar|aadhar|voter|photo id|government.*id|identity|ಆಧಾರ್|ಗುರುತಿನ ಚೀಟಿ|ಮತದಾರ|ವೋಟರ್)/.test(s)) return ICON_SPECS.idCard;
  if (/(mcp|thayi|mamta|rch|picme|lms|swasthya|seva card|ತಾಯಿ ಕಾರ್ಡ್|ಮಾತೃ ಸಂರಕ್ಷಣಾ|ಮಮತಾ|ಸ್ವಾಸ್ಥ್ಯ ಸಾಥಿ)/.test(s)) return ICON_SPECS.mcpCard;
  if (/(hospital|discharge|sonography|blood test|anc|checkup|admission|referral|ಆಸ್ಪತ್ರೆ|ಹೆರಿಗೆ|ಡಿಸ್ಚಾರ್ಜ್|ತಪಾಸಣೆ|ಸ್ಕ್ಯಾನಿಂಗ್|ರಕ್ತ|ದಾಖಲಾತಿ)/.test(s)) return ICON_SPECS.hospital;
  if (/(anganwadi|ಅಂಗನವಾಡಿ|registration|ನೋಂದಣಿ|certificate|ಪ್ರಮಾಣಪತ್ರ|ಪತ್ರ)/.test(s)) return ICON_SPECS.document;
  return ICON_SPECS.document;
}

function resolveSchemeContentIcon(text: string, fallback: IconSpec = ICON_SPECS.document): IconSpec {
  const s = (text || '').toLowerCase();
  if (/(₹|cash|dbt|rupee|money|financial|wage|assistance|install?ment|transfer|ನಗದು|ಧನಸಹಾಯ|ರೂ|ಹಣ|ಜಮೆ|ಕಂತು|ಆರ್ಥಿಕ|ವೇತನ)/.test(s)) return ICON_SPECS.money;
  if (/(milk|dairy|ಹಾಲು)/.test(s)) return ICON_SPECS.milk;
  if (/(egg|meal|food|cooked|diet|nutrition|ration|supplement|ಮೊಟ್ಟೆ|ಊಟ|ಆಹಾರ|ಪೌಷ್ಟಿಕ|ಬಿಸಿ ಊಟ)/.test(s)) return ICON_SPECS.food;
  if (/(hospital|delivery|health cent|clinic|phc|chc|ambulance|discharge|vaccine|ಆಸ್ಪತ್ರೆ|ಹೆರಿಗೆ|ಆರೋಗ್ಯ ಕೇಂದ್ರ|ಆಂಬ್ಯುಲೆನ್ಸ್|ಲಸಿಕೆ)/.test(s)) return ICON_SPECS.hospital;
  if (/(pregnant|mother|woman|women|lactating|girl|child|ಗರ್ಭಿಣಿ|ತಾಯಿ|ಮಹಿಳೆ|ಬಾಣಂತಿ|ಹೆಣ್ಣು|ಮಗು)/.test(s)) return ICON_SPECS.women;
  if (/(mobile|phone|ಮೊಬೈಲ್|ದೂರವಾಣಿ)/.test(s)) return ICON_SPECS.phone;
  if (/(passbook|bank|account|ಪಾಸ್‌ಬುಕ್|ಬ್ಯಾಂಕ್|ಖಾತೆ)/.test(s)) return ICON_SPECS.bank;
  if (/(aadhaar|aadhar|ಆಧಾರ್|ಗುರುತಿನ ಚೀಟಿ)/.test(s)) return ICON_SPECS.idCard;
  if (/(ration|bpl|ಪಡಿತರ|ರೇಷನ್)/.test(s)) return ICON_SPECS.rationCard;
  return fallback;
}

const PictureIconBadge: React.FC<{
  spec: IconSpec;
  size?: 'md' | 'lg';
  t: (key: string, fallback?: string) => string;
}> = ({ spec, size = 'md', t }) => {
  const { Icon } = spec;
  const label = t(spec.labelKey, spec.fallbackLabel);
  const boxClass = size === 'lg' ? 'w-10 h-10 rounded-xl' : 'w-9 h-9 rounded-xl';
  const iconClass = size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <span
      role="img"
      aria-label={label}
      title={label}
      className={`${boxClass} ${spec.bgClass} inline-flex items-center justify-center shrink-0 shadow-sm`}
    >
      <Icon className={iconClass} strokeWidth={2.25} aria-hidden="true" />
    </span>
  );
};

export const SchemeCard: React.FC<SchemeCardProps> = ({ scheme }) => {
  const { t } = useLanguage();
  const isCentral = (scheme as any).category === 'Central Government' || (scheme as any).level === 'Central';

  const badgeLabel = (scheme as any).badge_label || (scheme as any).badgeText || (
    isCentral
      ? t('schemes.centralStateBadge', 'CENTRAL HEALTH SCHEME')
      : `${((scheme as any).state || 'KARNATAKA').toUpperCase()} ${t('schemes.stateSchemeBadge', 'STATE SCHEME')}`
  );

  const benefitTag =
    (scheme as any).benefit_tag ||
    (scheme as any).cashAmountHighlight ||
    (scheme as any).cashAssistance ||
    (scheme as any).benefit_summary ||
    (scheme as any).mainBenefit ||
    'Maternal Health Benefit';

  const title = (scheme as any).title || 'Government Welfare Scheme';
  const state = (scheme as any).state || 'Karnataka';
  const rawPortalUrl = String((scheme as any).official_portal_url || (scheme as any).officialPortalUrl || (scheme as any).portalUrl || '').trim();
  const hasValidPortalUrl = /^https:\/\/[^\s]+/i.test(rawPortalUrl) && rawPortalUrl !== '#';
  const objective = (scheme as any).objective || (scheme as any).description || 'Ensure free and accessible maternal and newborn healthcare for every family.';
  const eligibilitySummary = (scheme as any).eligibility_summary || (scheme as any).eligibility || 'All pregnant women and sick newborns receiving care at government health facilities.';
  const mainBenefit = (scheme as any).main_benefit || (scheme as any).mainBenefit || (scheme as any).benefits || 'Free delivery, medicines, diagnostics, diet, and transport support as per scheme guidelines.';
  const requiredDocuments: string[] =
    (scheme as any).required_documents ||
    (scheme as any).requiredDocuments ||
    (scheme as any).documentsNeeded ||
    [
      'MCP (Mother and Child Protection) Card',
      'Valid government photo ID'
    ];

  const headerIcon = resolveSchemeContentIcon(`${title} ${benefitTag} ${mainBenefit}`, ICON_SPECS.money);
  const benefitIcon = resolveSchemeContentIcon(`${benefitTag} ${mainBenefit}`, ICON_SPECS.money);
  const eligibilityIcon = resolveSchemeContentIcon(eligibilitySummary, ICON_SPECS.women);
  const objectiveIcon = resolveSchemeContentIcon(objective, ICON_SPECS.objective);
  const portalLabel = t('schemes.officialPortal', 'Official Portal');
  const portalAria = `${portalLabel} — ${t('schemeIcon.portal', 'Official government portal')}`;

  return (
    <div className="rounded-2xl bg-[#FDFBF7] border border-[#EBE3D8] p-5 sm:p-6 max-w-5xl shadow-sm font-sans my-4">
      {/* Top Meta Header Bar */}
      <div className="flex flex-wrap justify-between items-center gap-2 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="bg-[#423329] text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
            {badgeLabel}
          </span>
          <span className="bg-[#F2EAE1] text-[#3B2D24] text-xs font-semibold px-3 py-1 rounded-full border border-[#E2D6CB]">
            {benefitTag}
          </span>
          <span className="bg-[#2C4A3E] text-white text-xs font-semibold px-3 py-1 rounded-full">
            {state}
          </span>
        </div>

        {/* Actions: Listen & Verified Official Portal Link */}
        <div className="flex flex-wrap items-center gap-2">
          <VoiceSchemeButton scheme={scheme} size="sm" />
          {hasValidPortalUrl && (
            <a
              href={rawPortalUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={portalAria}
              className="bg-[#423329] hover:bg-[#2C211A] text-white text-xs font-bold px-3.5 py-2 rounded-full flex items-center gap-2 transition shadow-xs"
            >
              <span className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              </span>
              <span>{portalLabel} ↗</span>
            </a>
          )}
        </div>
      </div>

      {/* Scheme Title */}
      <div className="mb-4 flex items-center gap-3">
        <PictureIconBadge spec={headerIcon} size="lg" t={t} />
        <h2 className="text-lg md:text-xl font-extrabold text-[#2C211A] tracking-wide leading-snug">
          {title}
        </h2>
      </div>

      {/* Objective Banner (text + picture icon — no cartoon illustrations) */}
      <div className="bg-[#FAF3E8] p-4 sm:p-5 rounded-2xl border border-[#EDE3D5] mb-5 shadow-xs">
        <div className="flex items-center gap-3 mb-2">
          <PictureIconBadge spec={ICON_SPECS.objective} size="md" t={t} />
          <h3 className="text-sm sm:text-base font-black text-[#2C211A] tracking-tight">
            {t('schemes.objective', 'Objective')}
          </h3>
        </div>
        <div className="flex items-start gap-3">
          <PictureIconBadge spec={objectiveIcon} size="md" t={t} />
          <p className="text-xs sm:text-sm text-[#423329] leading-relaxed font-medium pt-1">
            {objective}
          </p>
        </div>
      </div>

      {/* 3 Structured Text Cards Grid (no cartoon illustrations) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. ELIGIBILITY */}
        <div className="bg-[#FDF1EE] p-4 sm:p-5 rounded-2xl border border-[#F7DAD5] shadow-xs space-y-3">
          <div className="flex items-center gap-2.5">
            <PictureIconBadge spec={ICON_SPECS.eligibility} size="md" t={t} />
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#E2665B]/15 text-[#923527] border border-[#E2665B]/25 text-[11px] font-black uppercase tracking-wider">
              {t('schemes.eligibility', 'ELIGIBILITY')}
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <PictureIconBadge spec={eligibilityIcon} size="md" t={t} />
            <p className="text-xs text-[#5C322B] leading-relaxed font-medium">
              {eligibilitySummary}
            </p>
          </div>
        </div>

        {/* 2. KEY BENEFITS */}
        <div className="bg-[#F1F8F3] p-4 sm:p-5 rounded-2xl border border-[#D7EBDB] shadow-xs space-y-3">
          <div className="flex items-center gap-2.5">
            <PictureIconBadge spec={benefitIcon} size="md" t={t} />
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#3E8E56]/15 text-[#215E34] border border-[#3E8E56]/25 text-[11px] font-black uppercase tracking-wider">
              {t('schemes.keyBenefits', 'KEY BENEFITS')}
            </span>
          </div>
          <div className="flex items-start gap-2.5">
            <PictureIconBadge spec={resolveSchemeContentIcon(mainBenefit, ICON_SPECS.money)} size="md" t={t} />
            <p className="text-xs text-[#2B4A31] leading-relaxed font-medium">
              {mainBenefit}
            </p>
          </div>
        </div>

        {/* 3. REQUIRED DOCUMENTS */}
        <div className="bg-[#EFF5FC] p-4 sm:p-5 rounded-2xl border border-[#D5E5F6] shadow-xs space-y-3">
          <div className="flex items-center gap-2.5">
            <PictureIconBadge spec={ICON_SPECS.document} size="md" t={t} />
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#3483DC]/15 text-[#1C4E86] border border-[#3483DC]/25 text-[11px] font-black uppercase tracking-wider">
              {t('schemes.requiredDocuments', 'REQUIRED DOCUMENTS')}
            </span>
          </div>
          <ul className="text-xs text-[#2A4461] space-y-2.5">
            {requiredDocuments.map((doc, idx) => (
              <li key={idx} className="flex items-center gap-2.5">
                <PictureIconBadge spec={resolveDocumentIcon(doc)} size="md" t={t} />
                <span className="font-medium leading-snug">{doc}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SchemeCard;
