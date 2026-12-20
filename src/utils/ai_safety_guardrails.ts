/**
 * Deterministic Safety Guardrails for PregNutri AI Helper.
 * Ensures the assistant:
 *  - Detects maternal danger signs and returns an urgent emergency/doctor message immediately
 *  - Never prescribes medicines or recommends dosages
 *  - Never diagnoses medical conditions
 *  - Uses plain, calm language aligned with verified maternal nutrition guidelines
 */

export type GuardrailFlagType = 'none' | 'emergency' | 'medication_dose' | 'diagnosis';

export interface GuardrailResult {
  flagged: boolean;
  flagType: GuardrailFlagType;
  responseText?: string;
}

const EMERGENCY_PATTERNS: RegExp[] = [
  /\b(bleeding|vaginal bleed|spotting|heavy bleed|blood loss)\b/i,
  /\b(reduced|decreased|less|no|stopped|not feeling)\b.{0,24}\b(baby|fetal|foetal|kick|movement|movements)\b/i,
  /\b(severe|intense|unbearable|sudden)\b.{0,20}\b(headache|abdominal pain|stomach pain|belly pain|cramp|cramps|chest pain)\b/i,
  /\b(blurred vision|blurry vision|double vision|seeing spots|vision loss)\b/i,
  /\b(sudden swelling|swelling.{0,12}face|swelling.{0,12}hands|face.{0,12}swell)\b/i,
  /\b(water broke|water breaking|leaking fluid|fluid leak|amniotic)\b/i,
  /\b(seizure|convulsion|fits|fainted|fainting|unconscious|shortness of breath|trouble breathing|can'?t breathe)\b/i,
  /\b(high fever|102|103|104)\b/i,
  // Kannada danger signs
  /(ರಕ್ತಸ್ರಾವ|ಮಗುವಿನ ಚಲನೆ|ಚಲನೆ ಕಡಿಮೆ|ತಲೆನೋವು|ದೃಷ್ಟಿ ಮಂಜು|ಮುಖ ಊತ|ಕೈ ಊತ|ಹೊಟ್ಟೆ ನೋವು|ನೀರು ಸೋರುತ್ತಿದೆ|ಮೂರ್ಛೆ|ಉಸಿರಾಟದ ತೊಂದರೆ)/i,
  // Hindi danger signs
  /(रक्तस्राव|खून आ रहा|बच्चे की हलचल|हलचल कम|तेज सिरदर्द|धुंधला दिखना|चेहरे पर सूजन|हाथों में सूजन|तेज पेट दर्द|पानी रिस रहा|बेहोशी|सांस लेने में तकलीफ)/i
];

const MEDICATION_DOSE_PATTERNS: RegExp[] = [
  /\b(dose|dosage|how many mg|how much mg|mg should i take|tablets? should i take|pills? should i take)\b/i,
  /\b(prescribe|prescription|recommend a medicine|which medicine|which tablet|medicine for)\b/i,
  /\b(paracetamol|dolo|crocin|ibuprofen|aspirin|metformin|insulin|thyronorm|eltroxin|antibiotic|amoxicillin|azithromycin|steroid|nifedipine|labetalol|magnesium sulfate)\b/i,
  /(ಡೋಸ್|ಮಾತ್ರೆ ಎಷ್ಟು|ಯಾವ ಮಾತ್ರೆ|ಔಷಧಿ ಬರೆಯಿರಿ|ಪ್ಯಾರಸಿಟಮಾಲ್)/i,
  /(खुराक|कितनी गोली|कौन सी दवा|दवा लिख)/i
];

const DIAGNOSIS_PATTERNS: RegExp[] = [
  /\b(diagnose me|diagnosis|do i have|am i having|is this preeclampsia|is this gestational diabetes|am i anemic|am i anaemic|confirm if i have|tell me what disease)\b/i,
  /(ರೋಗನಿರ್ಣಯ|ನನಗೆ.*ಇದೆಯೇ|ಪರೀಕ್ಷಿಸಿ ಹೇಳಿ)/i,
  /(निदान|क्या मुझे.*है)/i
];

export function evaluateChatSafetyGuardrail(
  message: string,
  language: string = 'en'
): GuardrailResult {
  const text = (message || '').trim();
  if (!text) return { flagged: false, flagType: 'none' };

  const lang = (language || 'en').toLowerCase().slice(0, 2);

  // 1. Emergency danger signs (highest priority)
  if (EMERGENCY_PATTERNS.some((re) => re.test(text))) {
    const emergencyCopy: Record<string, string> = {
      kn: 'ತುರ್ತು ಎಚ್ಚರಿಕೆ: ನೀವು ತಿಳಿಸಿರುವ ಲಕ್ಷಣಗಳಿಗೆ ತಕ್ಷಣ ವೈದ್ಯರ ಅಥವಾ ಆಸ್ಪತ್ರೆಯ ಪರೀಕ್ಷೆ ಅಗತ್ಯವಿದೆ. ದಯವಿಟ್ಟು ಕಾಯಬೇಡಿ — ಈಗಲೇ ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಸಂಪರ್ಕಿಸಿ, ಹತ್ತಿರದ ಹೆರಿಗೆ ಆಸ್ಪತ್ರೆಗೆ ಭೇಟಿ ನೀಡಿ, ಅಥವಾ 108 / 112 ಕ್ಕೆ ಕರೆ ಮಾಡಿ. ಈ ಅಪ್ಲಿಕೇಶನ್ ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ.',
      hi: 'तत्काल चेतावनी: आपके बताए गए लक्षणों के लिए तुरंत डॉक्टर या अस्पताल की जांच आवश्यक है। कृपया देर न करें — अभी अपने डॉक्टर से संपर्क करें, नजदीकी अस्पताल जाएं या 108 / 112 पर कॉल करें। यह ऐप चिकित्सकीय निदान नहीं कर सकता।',
      en: 'Urgent safety notice: The symptoms you mentioned need prompt medical evaluation. Please do not wait — contact your doctor, go to the nearest maternity hospital, or call 108 / 112 right away (or tap Emergency SOS). This app cannot diagnose emergencies.'
    };
    return {
      flagged: true,
      flagType: 'emergency',
      responseText: emergencyCopy[lang] || emergencyCopy.en
    };
  }

  // 2. Medication / dosage refusal
  if (MEDICATION_DOSE_PATTERNS.some((re) => re.test(text))) {
    const medCopy: Record<string, string> = {
      kn: 'ನಾನು ಔಷಧಿಗಳನ್ನು ಸೂಚಿಸಲು ಅಥವಾ ಮಾತ್ರೆಗಳ ಪ್ರಮಾಣವನ್ನು (ಡೋಸ್) ನೀಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ದಯವಿಟ್ಟು ಯಾವುದೇ ಮಾತ್ರೆ, ಸಪ್ಲಿಮೆಂಟ್ ಅಥವಾ ಡೋಸ್ ಬದಲಾವಣೆಗೂ ಮೊದಲು ನಿಮ್ಮ ವೈದ್ಯರು ಅಥವಾ ಫಾರ್ಮಸಿಸ್ಟ್ ಅವರನ್ನು ಸಂಪರ್ಕಿಸಿ. ನಾನು ಕೇವಲ ಪರಿಶೀಲಿಸಿದ ಆಹಾರ ಮತ್ತು ಪೌಷ್ಟಿಕಾಂಶ ಮಾಹಿತಿಯನ್ನು ಮಾತ್ರ ಹಂಚಿಕೊಳ್ಳಬಲ್ಲೆ.',
      hi: 'मैं दवाएं लिखने या खुराक (डोज़) बताने में असमर्थ हूं। कृपया किसी भी दवा, सप्लीमेंट या खुराक में बदलाव के लिए अपने डॉक्टर से पूछें। मैं केवल सत्यापित आहार और पोषण जानकारी ही साझा कर सकती हूं।',
      en: 'I cannot prescribe medicines or suggest medication dosages. Please check directly with your doctor or pharmacist before taking or changing any tablet, medicine, or supplement dose. I can only share nutrition information from verified datasets.'
    };
    return {
      flagged: true,
      flagType: 'medication_dose',
      responseText: medCopy[lang] || medCopy.en
    };
  }

  // 3. Diagnosis refusal
  if (DIAGNOSIS_PATTERNS.some((re) => re.test(text))) {
    const diagCopy: Record<string, string> = {
      kn: 'ನಾನು ವೈದ್ಯಕೀಯ ರೋಗನಿರ್ಣಯ ಮಾಡಲು ಸಾಧ್ಯವಿಲ್ಲ. ನಿಖರವಾದ ಪರೀಕ್ಷೆ ಮತ್ತು ಸಲಹೆಗಾಗಿ ದಯವಿಟ್ಟು ನಿಮ್ಮ ಸ್ತ್ರೀರೋಗ ತಜ್ಞರು (ವೈದ್ಯರು) ಅಥವಾ ಹತ್ತಿರದ ಆರೋಗ್ಯ ಕೇಂದ್ರವನ್ನು ಭೇಟಿ ಮಾಡಿ. ನೀವು ಪರಿಶೀಲಿಸಿದ ಗರ್ಭಿಣಿಯರ ಆಹಾರ ಮತ್ತು ಪೋಷಕಾಂಶಗಳ ಬಗ್ಗೆ ಕೇಳಬಹುದು.',
      hi: 'मैं चिकित्सीय निदान नहीं कर सकती। सही जांच और सलाह के लिए कृपया अपने डॉक्टर से मिलें। आप सत्यापित गर्भावस्था आहार और पोषण के बारे में पूछ सकती हैं।',
      en: 'I cannot diagnose any medical condition. For an accurate check-up and advice, please consult your doctor or antenatal clinic. I can help with verified pregnancy food and nutrition guidance.'
    };
    return {
      flagged: true,
      flagType: 'diagnosis',
      responseText: diagCopy[lang] || diagCopy.en
    };
  }

  return { flagged: false, flagType: 'none' };
}
