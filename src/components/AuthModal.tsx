import React, { useState } from 'react';
import {
  Lock,
  Mail,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Sparkles,
  RefreshCw,
  Globe,
  X
} from 'lucide-react';
import { authService } from '../services/auth_service';
import { AuthUser } from '../types';
import { useLanguage } from '../services/language_service';
import { getFirebaseErrorMessage } from '../firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose?: () => void;
  onAuthSuccess: (user: AuthUser, needsProfileSetup: boolean) => void;
  canDismiss?: boolean;
  pendingUser?: AuthUser | null;
}

type AuthTab = 'login' | 'signup' | 'forgot';

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  canDismiss = false
}) => {
  const { t, currentLanguageCode, setLanguage, languages } = useLanguage();
  const [activeTab, setActiveTab] = useState<AuthTab>('login');

  // Sign In Form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Create Account Form state (name, email/phone, password only)
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Forgot password
  const [resetEmail, setResetEmail] = useState('');

  // UI status
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [loginPhotoFailed, setLoginPhotoFailed] = useState(false);

  if (!isOpen) return null;

  const handleSwitchTab = (tab: AuthTab) => {
    setActiveTab(tab);
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
    setInfoNotice(null);
  };

  const normalizeEmailOrPhone = (raw: string): { isValid: boolean; email: string; isPhone: boolean } => {
    const trimmed = raw.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(trimmed)) {
      return { isValid: true, email: trimmed, isPhone: false };
    }
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 10 || (digits.length === 12 && digits.startsWith('91'))) {
      const normalized = digits.slice(-10);
      return { isValid: true, email: `${normalized}@phone.pregnutri.app`, isPhone: true };
    }
    return { isValid: false, email: trimmed, isPhone: false };
  };

  const captureAuthError = (errOrCode: any, fallbackKey: string) => {
    const code = typeof errOrCode === 'string' ? errOrCode : errOrCode?.code || null;
    setErrorCode(code);
    if (code) {
      setErrorMsg(getFirebaseErrorMessage({ code }));
    } else if (errOrCode?.message && !String(errOrCode.message).includes('auth/')) {
      setErrorMsg(String(errOrCode.message));
    } else {
      setErrorMsg(t(fallbackKey, 'Sign-in could not be completed. Please try again.'));
    }
  };

  // -------------------------------------------------------------
  // 1. EMAIL / PHONE & PASSWORD LOGIN
  // -------------------------------------------------------------
  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isGoogleLoading) return;
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
    setInfoNotice(null);

    const parsed = normalizeEmailOrPhone(loginEmail);
    if (!loginEmail.trim()) {
      setErrorMsg(t('auth.errEmailRequired', 'Please enter your email or phone number.'));
      return;
    }
    if (!parsed.isValid) {
      setErrorMsg(t('auth.errEmailInvalid', 'Please enter a valid email address or 10-digit phone number.'));
      return;
    }
    if (!loginPassword) {
      setErrorMsg(t('auth.errPasswordRequired', 'Please enter your password.'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.firebaseLogin(parsed.email, loginPassword);

      if (!res.success || !res.user) {
        if ((res as any)?.code) {
          captureAuthError((res as any).code, 'auth.loginFailed');
        } else if (String(res.message || '').includes('auth/internal-error')) {
          captureAuthError('auth/internal-error', 'auth.loginFailed');
        } else if (String(res.message || '').includes('auth/unauthorized-domain')) {
          captureAuthError('auth/unauthorized-domain', 'auth.loginFailed');
        } else {
          setErrorMsg(res.message || t('auth.loginFailed', 'Login failed. Please check your credentials and try again.'));
        }
        setIsLoading(false);
        return;
      }

      setSuccessMsg(t('auth.loginSuccess', 'Signed in successfully.'));
      setTimeout(() => {
        setIsLoading(false);
        onAuthSuccess(res.user!, !res.user!.hasCompletedProfile);
      }, 250);
    } catch (err: any) {
      setIsLoading(false);
      captureAuthError(err, 'auth.loginFailed');
    }
  };

  // -------------------------------------------------------------
  // 2. CREATE ACCOUNT (NAME, EMAIL/PHONE, PASSWORD ONLY)
  // -------------------------------------------------------------
  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isGoogleLoading) return;
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
    setInfoNotice(null);

    const trimmedName = regName.trim();
    if (!trimmedName) {
      setErrorMsg(t('auth.errNameRequired', 'Please enter your full name.'));
      return;
    }
    if (trimmedName.length < 2) {
      setErrorMsg(t('auth.errNameShort', 'Full name must be at least 2 characters.'));
      return;
    }

    const parsed = normalizeEmailOrPhone(regEmail);
    if (!regEmail.trim()) {
      setErrorMsg(t('auth.errEmailRequired', 'Please enter your email or phone number.'));
      return;
    }
    if (!parsed.isValid) {
      setErrorMsg(t('auth.errEmailInvalid', 'Please enter a valid email address or 10-digit phone number.'));
      return;
    }

    if (!regPassword) {
      setErrorMsg(t('auth.errPasswordRequired', 'Please enter your password.'));
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg(t('auth.errPasswordShort', 'Password must be at least 6 characters long.'));
      return;
    }
    if (!regConfirmPassword) {
      setErrorMsg(t('auth.errConfirmRequired', 'Please confirm your password.'));
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg(t('auth.errPasswordsMismatch', 'Passwords do not match.'));
      return;
    }
    if (!termsAccepted) {
      setErrorMsg(t('auth.errTermsRequired', 'Please agree to the Privacy Policy and Terms of Service.'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.firebaseSignUp({
        fullName: trimmedName,
        email: parsed.email,
        password: regPassword
      });

      if (!res.success || !res.user) {
        if ((res as any)?.code) {
          captureAuthError((res as any).code, 'auth.signupFailed');
        } else if (String(res.message || '').includes('auth/internal-error')) {
          captureAuthError('auth/internal-error', 'auth.signupFailed');
        } else if (String(res.message || '').includes('auth/unauthorized-domain')) {
          captureAuthError('auth/unauthorized-domain', 'auth.signupFailed');
        } else {
          setErrorMsg(res.message || t('auth.signupFailed', 'Registration failed. Please check your details and try again.'));
        }
        setIsLoading(false);
        return;
      }

      setSuccessMsg(t('auth.signupSuccess', 'Account created. Let us complete your profile.'));
      setTimeout(() => {
        setIsLoading(false);
        onAuthSuccess(res.user!, true);
      }, 250);
    } catch (err: any) {
      setIsLoading(false);
      captureAuthError(err, 'auth.signupFailed');
    }
  };

  // -------------------------------------------------------------
  // 3. CONTINUE WITH GOOGLE
  // -------------------------------------------------------------
  const handleGoogleSignIn = async () => {
    if (isLoading || isGoogleLoading) return;
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);
    setInfoNotice(null);
    setIsGoogleLoading(true);

    try {
      const res = await authService.firebaseGoogleSignIn();

      if (res.redirecting) {
        setInfoNotice(t('auth.googleRedirecting', 'Redirecting to Google sign-in...'));
        return;
      }

      if ((res as any)?.cancelled) {
        setIsGoogleLoading(false);
        setInfoNotice(t('auth.popupClosed', 'Sign-in window was closed. Please try again.'));
        return;
      }

      if (!res.success || !res.user) {
        setIsGoogleLoading(false);
        if ((res as any)?.code) {
          captureAuthError((res as any).code, 'auth.googleFailed');
        } else if (String(res.message || '').includes('auth/internal-error')) {
          captureAuthError('auth/internal-error', 'auth.googleFailed');
        } else if (String(res.message || '').includes('auth/unauthorized-domain')) {
          captureAuthError('auth/unauthorized-domain', 'auth.googleFailed');
        } else {
          setErrorMsg(res.message || t('auth.googleFailed', 'Google sign-in could not be completed. Please try again.'));
        }
        return;
      }

      setSuccessMsg(t('auth.loginSuccess', 'Signed in successfully.'));
      setTimeout(() => {
        setIsGoogleLoading(false);
        onAuthSuccess(res.user!, Boolean(res.isNewUser || !res.user!.hasCompletedProfile));
      }, 250);
    } catch (err: any) {
      setIsGoogleLoading(false);
      if (err?.code === 'auth/popup-closed-by-user' || err?.code === 'auth/cancelled-popup-request') {
        setInfoNotice(t('auth.popupClosed', 'Sign-in window was closed. Please try again.'));
        return;
      }
      captureAuthError(err, 'auth.googleFailed');
    }
  };

  // -------------------------------------------------------------
  // 4. FORGOT PASSWORD
  // -------------------------------------------------------------
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setErrorMsg(null);
    setErrorCode(null);
    setSuccessMsg(null);

    const trimmedEmail = resetEmail.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg(t('auth.resetInvalidEmail', 'Please enter your registered email address.'));
      return;
    }

    setIsLoading(true);
    try {
      const res = await authService.firebaseSendPasswordReset(trimmedEmail);
      setIsLoading(false);

      if (!res.success) {
        setErrorMsg(res.message || t('auth.resetFailed', 'Failed to send password reset link.'));
        return;
      }

      setSuccessMsg(t('auth.resetSent', 'Password reset link sent. Please check your inbox.'));
    } catch (err: any) {
      setIsLoading(false);
      captureAuthError(err, 'auth.resetFailed');
    }
  };

  const showInternalErrorNotice =
    errorCode === 'auth/internal-error' ||
    errorCode === 'auth/configuration-not-found' ||
    errorCode === 'auth/operation-not-allowed' ||
    Boolean(errorMsg && /configuration|storage|internal/i.test(errorMsg));

  const showUnauthorizedNotice =
    errorCode === 'auth/unauthorized-domain' ||
    Boolean(errorMsg && /unauthorized domain/i.test(errorMsg));

  return (
    <div className="fixed inset-0 z-50 bg-gradient-to-br from-[#1C2C2B]/90 via-[#243B38]/85 to-[#523D35]/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="backdrop-blur-[15px] saturate-[180%] bg-white/50 rounded-3xl max-w-lg md:max-w-4xl lg:max-w-5xl w-full shadow-2xl border border-white/60 overflow-hidden text-[#223030] my-6 animate-in fade-in zoom-in-95 grid grid-cols-1 md:grid-cols-12">
        {/* Left Side: Hero Panel */}
        <div className="md:col-span-5 bg-gradient-to-b from-[#1C2C2B] via-[#243B38] to-[#182625] text-[#EFEFE9] p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden border-b md:border-b-0 md:border-r border-white/20">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-400/15 rounded-full blur-3xl pointer-events-none" />

          {/* Brand Header (no duplicate tagline) */}
          <div className="relative z-10">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-2xl bg-[#523D35] border border-amber-200/40 flex items-center justify-center font-black text-xl text-[#EFEFE9] shadow-inner">
                P
              </div>
              <span className="font-extrabold text-lg tracking-tight">
                PregNutri <span className="text-amber-300">AI</span>
              </span>
            </div>
          </div>

          {/* Center: Photo Slot (hidden completely if file does not exist, showing only logo and tagline on gradient) */}
          <div className="my-4 flex flex-col items-center justify-center relative z-10">
            {(() => {
              const photoAltFallbacks: Record<string, string> = {
                en: 'Expectant mother smiling warmly',
                kn: 'ನಗುತ್ತಿರುವ ಗರ್ಭಿಣಿ ತಾಯಿ',
                hi: 'मुस्कुराती हुई गर्भवती माँ',
                ta: 'புன்னகைக்கும் கர்ப்பிணித் தாய்',
                te: 'నవ్వుతున్న గర్భిణి తల్లి',
                ml: 'പുഞ്ചിരിക്കുന്ന ഗർഭിണിയായ അമ്മ',
                mr: 'हसणारी गर्भवती आई',
                bn: 'হাস্যোজ্জ্বল গর্ভবতী মা',
                gu: 'હસતી ગર્ભવતી માતા',
                pa: 'ਮੁਸਕਰਾਉਂਦੀ ਗਰਭਵਤੀ ਮਾਂ',
                or: 'ହସୁଥିବା ଗର୍ଭବତୀ ମା'
              };
              const localizedPhotoAlt =
                currentLanguageCode === 'kn'
                  ? 'ಸಂತೋಷವಾಗಿರುವ ಗರ್ಭಿಣಿ ಮಹಿಳೆ'
                  : currentLanguageCode === 'en'
                    ? 'A happy pregnant woman'
                    : t(
                        'auth.heroPhotoAlt',
                        photoAltFallbacks[currentLanguageCode] || 'A happy pregnant woman'
                      );
              return !loginPhotoFailed ? (
                <div
                  data-photo-slot="login-pregnant-mother"
                  className="relative w-36 h-40 sm:w-44 sm:h-48 md:w-52 md:h-auto md:aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl border-2 border-white/30 bg-gradient-to-br from-[#2B4C48] via-[#3B5F58] to-[#8C6D46]"
                >
                  <img
                    src="/images/login-pregnant-mother.jpg"
                    alt={localizedPhotoAlt}
                    onError={() => setLoginPhotoFailed(true)}
                    className="w-full h-full object-cover object-[43%_15%]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1C2C2B]/40 via-transparent to-transparent pointer-events-none" />
                </div>
              ) : null;
            })()}

            {/* Single tagline shown once */}
            <p className="mt-4 text-center max-w-xs text-xs font-medium text-teal-100 leading-relaxed">
              {t('auth.loginSubtitle', 'Personalized maternal nutrition & wellness companion')}
            </p>
          </div>

          {/* Trust Badges */}
          <div className="pt-3 border-t border-teal-800/60 space-y-2 text-xs text-teal-100 relative z-10">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-medium text-teal-50">{t('auth.badgeIcmr', 'ICMR-NIN 2020 Maternal Standard')}</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-medium text-teal-50">{t('auth.badgeRegional', 'Regional Indian Maternal Nutrition')}</span>
            </div>
          </div>
        </div>

        {/* Right Side: Authentication Forms */}
        <div className="md:col-span-7 flex flex-col bg-white/50 backdrop-blur-[15px] saturate-[180%]">
          {/* Header with Language Selector */}
          <div className="p-4 sm:p-5 flex items-center justify-between gap-2 border-b border-white/60 bg-white/40 backdrop-blur-md">
            <div className="md:hidden flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#223030] text-[#EFEFE9] flex items-center justify-center font-bold text-sm">
                P
              </div>
              <span className="font-extrabold text-sm text-[#223030]">PregNutri AI</span>
            </div>

            <div className="hidden md:block">
              <span className="text-xs font-bold text-[#523D35] uppercase tracking-wider">
                {activeTab === 'signup' ? t('auth.signUp', 'Create Account') : t('auth.signIn', 'Sign In')}
              </span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <label className="flex items-center gap-1.5 bg-white/90 border border-[#959D90]/50 rounded-xl px-2.5 py-1.5 text-xs text-[#223030] shadow-xs">
                <Globe className="w-3.5 h-3.5 text-[#523D35] shrink-0" />
                <span className="sr-only">{t('auth.languageLabel', 'Language')}</span>
                <select
                  aria-label={t('auth.languageLabel', 'Language')}
                  value={currentLanguageCode}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="bg-transparent text-xs font-bold text-[#223030] outline-none cursor-pointer max-w-[130px]"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.native} ({lang.name})
                    </option>
                  ))}
                </select>
              </label>

              {canDismiss && onClose && (
                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-xl bg-white/80 hover:bg-white text-[#223030] transition cursor-pointer border border-[#959D90]/40 shadow-xs"
                  title={t('auth.closeDialog', 'Close Dialog')}
                  aria-label={t('auth.closeDialog', 'Close Dialog')}
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="grid grid-cols-2 p-1.5 bg-white/40 backdrop-blur-md border-b border-white/60">
            <button
              type="button"
              onClick={() => handleSwitchTab('login')}
              className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'login' || activeTab === 'forgot'
                  ? 'bg-[#223030] text-[#EFEFE9] shadow-sm'
                  : 'text-[#523D35] hover:text-[#223030]'
              }`}
            >
              <span>{t('auth.signIn', 'Sign In')}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('signup')}
              className={`py-2 text-xs font-bold rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'signup'
                  ? 'bg-[#223030] text-[#EFEFE9] shadow-sm'
                  : 'text-[#523D35] hover:text-[#223030]'
              }`}
            >
              <span>{t('auth.signUp', 'Create Account')}</span>
            </button>
          </div>

          <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto">
            {/* Error Message Banner */}
            {errorMsg && (
              <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs space-y-1.5 animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="font-semibold text-rose-800 leading-relaxed flex-1">{errorMsg}</p>
                </div>
              </div>
            )}

            {/* Friendly Help Notice for Authorized Domain */}
            {showUnauthorizedNotice && (
              <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2 text-xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1.5">
                    <h4 className="font-bold text-amber-900">{t('auth.unauthorizedTitle', 'Domain Not Authorized')}</h4>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      {t('auth.unauthorizedBody', 'This preview domain must be added in Firebase Console → Authentication → Settings → Authorized Domains.')}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleGoogleSignIn()}
                        disabled={isLoading || isGoogleLoading}
                        className="px-3.5 py-1.5 bg-[#223030] hover:bg-[#523D35] text-white rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        <RefreshCw className={`w-3 h-3 ${isGoogleLoading ? 'animate-spin' : ''}`} />
                        <span>{t('auth.retrySignIn', 'Retry Sign-In')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="px-3 py-1.5 bg-white hover:bg-neutral-100 text-[#523D35] border border-amber-300 rounded-xl font-bold text-xs transition cursor-pointer"
                      >
                        {t('auth.reloadPage', 'Reload Page')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Friendly Help Notice for Firebase internal-error / configuration */}
            {showInternalErrorNotice && !showUnauthorizedNotice && (
              <div className="mb-4 p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2 text-xs animate-in fade-in">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="flex-1 space-y-1.5">
                    <h4 className="font-bold text-amber-900">{t('auth.internalErrorTitle', 'Unable to reach sign-in service')}</h4>
                    <p className="text-[11px] text-amber-800 leading-relaxed">
                      {t('auth.internalErrorBody', 'Sign-in could not complete because of a service configuration or browser storage restriction. Please retry, allow cookies for this site, or verify Firebase Console settings.')}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="px-3 py-1.5 bg-white hover:bg-neutral-100 text-[#523D35] border border-amber-300 rounded-xl font-bold text-xs transition cursor-pointer"
                      >
                        {t('auth.reloadPage', 'Reload Page')}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Success Message Banner */}
            {successMsg && (
              <div className="mb-4 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed font-semibold">{successMsg}</div>
              </div>
            )}

            {/* Info Notice Banner */}
            {infoNotice && (
              <div className="mb-4 p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5 animate-in fade-in">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1 leading-relaxed font-medium">{infoNotice}</div>
              </div>
            )}

            {/* TAB 1: SIGN IN */}
            {activeTab === 'login' && (
              <div className="space-y-4">
                <div className="mb-1">
                  <h2 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight">
                    {t('auth.signIn', 'Sign In')}
                  </h2>
                </div>
                <form onSubmit={handleEmailLogin} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#223030] mb-1">
                      {t('auth.phoneOrEmailLabel', 'Email or Phone Number')} <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#523D35] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder={t('auth.phoneOrEmailPlaceholder', 'Enter your email or 10-digit phone number')}
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-bold text-[#223030]">
                        {t('auth.password', 'Password')} <span className="text-rose-600">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setResetEmail(loginEmail);
                          handleSwitchTab('forgot');
                        }}
                        className="text-[11px] font-semibold text-[#523D35] hover:text-[#223030] transition cursor-pointer"
                      >
                        {t('auth.forgotPassword', 'Forgot Password?')}
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[#523D35] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showLoginPassword ? 'text' : 'password'}
                        required
                        placeholder={t('auth.passwordPlaceholder', 'Enter your password')}
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-10 pr-10 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                      />
                      <button
                        type="button"
                        onClick={() => setShowLoginPassword(!showLoginPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#959D90] hover:text-[#523D35] cursor-pointer"
                      >
                        {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || isGoogleLoading}
                    className="w-full py-3 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#BBA58F]" />
                        <span>{t('common.loading', 'Loading...')}</span>
                      </span>
                    ) : (
                      <>
                        <span>{t('auth.signIn', 'Sign In')}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#BBA58F]" />
                      </>
                    )}
                  </button>
                </form>

                <div className="relative my-4 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#959D90]/40"></div>
                  </div>
                  <span className="relative bg-white/90 px-3.5 py-0.5 text-xs uppercase font-black text-[#523D35] tracking-wider rounded-full border border-white/80 shadow-xs">
                    {t('auth.orDivider', 'OR')}
                  </span>
                </div>

                <button
                  type="button"
                  id="btn-google-login"
                  onClick={() => handleGoogleSignIn()}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full py-3 px-4 bg-white hover:bg-neutral-50 active:bg-neutral-100 text-[#223030] border-2 border-[#523D35]/30 hover:border-[#523D35] font-extrabold text-sm rounded-xl transition duration-150 flex items-center justify-center gap-3 cursor-pointer shadow-xs hover:shadow-md disabled:opacity-60"
                >
                  {isGoogleLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-[#523D35]" />
                  ) : (
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  )}
                  <span>{isGoogleLoading ? t('auth.googleConnecting', 'Connecting with Google...') : t('auth.googleBtn', 'Continue with Google')}</span>
                </button>

                <div className="text-center pt-1">
                  <p className="text-xs text-[#523D35]">
                    {t('auth.noAccount', "Don't have an account?")}{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchTab('signup')}
                      className="font-bold text-[#223030] underline hover:text-[#523D35] cursor-pointer"
                    >
                      {t('auth.signUp', 'Create Account')}
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* TAB 2: CREATE ACCOUNT (Name, Email/Phone, Password ONLY) */}
            {activeTab === 'signup' && (
              <div className="space-y-4">
                <div className="mb-1">
                  <h2 className="text-xl sm:text-2xl font-black text-[#223030] tracking-tight">
                    {t('auth.signUp', 'Create Account')}
                  </h2>
                </div>
                <form onSubmit={handleEmailSignUp} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#223030] mb-1">
                      {t('auth.fullName', 'Full Name')} <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[#523D35] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder={t('auth.namePlaceholder', 'Enter your full name')}
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#223030] mb-1">
                      {t('auth.phoneOrEmailLabel', 'Email or Phone Number')} <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[#523D35] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        placeholder={t('auth.phoneOrEmailPlaceholder', 'Enter your email or 10-digit phone number')}
                        value={regEmail}
                        onChange={(e) => setRegEmail(e.target.value)}
                        className="w-full pl-10 pr-3 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#223030] mb-1">
                        {t('auth.password', 'Password')} <span className="text-rose-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#523D35] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showRegPassword ? 'text' : 'password'}
                          required
                          placeholder={t('auth.passwordPlaceholder', 'Enter your password')}
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          className="w-full pl-9 pr-8 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegPassword(!showRegPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#959D90] hover:text-[#523D35] cursor-pointer"
                        >
                          {showRegPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#223030] mb-1">
                        {t('auth.confirmPassword', 'Confirm Password')} <span className="text-rose-600">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-[#523D35] absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type={showRegConfirmPassword ? 'text' : 'password'}
                          required
                          placeholder={t('auth.confirmPlaceholder', 'Re-enter your password')}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          className="w-full pl-9 pr-8 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                        />
                        <button
                          type="button"
                          onClick={() => setShowRegConfirmPassword(!showRegConfirmPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#959D90] hover:text-[#523D35] cursor-pointer"
                        >
                          {showRegConfirmPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-white/60 backdrop-blur-sm rounded-xl border border-white/80 text-xs">
                    <label className="flex items-start gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={termsAccepted}
                        onChange={(e) => setTermsAccepted(e.target.checked)}
                        className="mt-0.5 rounded text-[#223030] focus:ring-[#523D35]"
                      />
                      <span className="text-[11px] text-[#523D35] leading-relaxed">
                        {t('auth.termsAgree', 'I agree to the Privacy Policy and Terms of Service. I understand PregNutri AI provides general nutrition guidance and does not replace my doctor.')}
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading || isGoogleLoading}
                    className="w-full py-3 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] font-bold text-xs rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-2">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#BBA58F]" />
                        <span>{t('auth.creatingAccount', 'Creating Account...')}</span>
                      </span>
                    ) : (
                      <>
                        <span>{t('auth.signUp', 'Create Account')}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#BBA58F]" />
                      </>
                    )}
                  </button>
                </form>

                <div className="relative my-4 text-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#959D90]/40"></div>
                  </div>
                  <span className="relative bg-white/90 px-3.5 py-0.5 text-xs uppercase font-black text-[#523D35] tracking-wider rounded-full border border-white/80 shadow-xs">
                    {t('auth.orDivider', 'OR')}
                  </span>
                </div>

                <button
                  type="button"
                  id="btn-google-signup"
                  onClick={() => handleGoogleSignIn()}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full py-3 px-4 bg-white hover:bg-neutral-50 active:bg-neutral-100 text-[#223030] border-2 border-[#523D35]/30 hover:border-[#523D35] font-extrabold text-sm rounded-xl transition duration-150 flex items-center justify-center gap-3 cursor-pointer shadow-xs hover:shadow-md disabled:opacity-60"
                >
                  {isGoogleLoading ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-[#523D35]" />
                  ) : (
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                  )}
                  <span>{isGoogleLoading ? t('auth.googleConnecting', 'Connecting with Google...') : t('auth.googleBtn', 'Continue with Google')}</span>
                </button>

                <div className="text-center pt-1">
                  <p className="text-xs text-[#523D35]">
                    {t('auth.haveAccount', 'Already have an account?')}{' '}
                    <button
                      type="button"
                      onClick={() => handleSwitchTab('login')}
                      className="font-bold text-[#223030] underline hover:text-[#523D35] cursor-pointer"
                    >
                      {t('auth.backToLogin', 'Sign In')}
                    </button>
                  </p>
                </div>
              </div>
            )}

            {/* TAB 3: FORGOT PASSWORD */}
            {activeTab === 'forgot' && (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <div className="text-left mb-2">
                  <h3 className="text-sm font-extrabold text-[#223030]">{t('auth.forgotTitle', 'Reset Your Password')}</h3>
                  <p className="text-[11px] text-[#523D35]">
                    {t('auth.forgotDesc', 'Enter your registered email address. We will send a password reset link to your inbox.')}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#223030] mb-1">
                    {t('auth.emailOrPhone', 'Email Address')}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#523D35] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      required
                      placeholder={t('auth.emailPlaceholder', 'Enter your email address')}
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      className="w-full pl-10 pr-3 py-2.5 bg-white rounded-xl border border-[#959D90]/50 text-xs text-[#223030] placeholder-[#959D90] focus:border-[#523D35] focus:outline-none transition shadow-xs"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('login')}
                    className="flex-1 py-2.5 bg-[#E8D9CD] hover:bg-[#BBA58F]/40 text-[#523D35] font-bold text-xs rounded-xl transition cursor-pointer"
                  >
                    {t('auth.backToLogin', 'Sign In')}
                  </button>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="flex-1 py-2.5 bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] font-bold text-xs rounded-xl transition cursor-pointer shadow-md disabled:opacity-70 flex items-center justify-center gap-1.5"
                  >
                    {isLoading ? (
                      <span className="flex items-center gap-1.5">
                        <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#BBA58F]" />
                        <span>{t('common.loading', 'Loading...')}</span>
                      </span>
                    ) : (
                      <span>{t('auth.resetBtn', 'Send Reset Link')}</span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
