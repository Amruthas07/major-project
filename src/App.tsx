import React, { useState, useEffect, Suspense, lazy } from 'react';
import { ShieldAlert, Phone, Lock, Baby, Sparkles } from 'lucide-react';
import { Header } from './components/Header';
import { MainNavigation, NavTabId } from './components/MainNavigation';
import { DashboardView } from './components/DashboardView';
const FoodScannerView = lazy(() => import('./components/FoodScannerView').then(m => ({ default: m.FoodScannerView })));
const FoodDatabaseView = lazy(() => import('./components/FoodDatabaseView').then(m => ({ default: m.FoodDatabaseView })));
const MealPlannerView = lazy(() => import('./components/MealPlannerView').then(m => ({ default: m.MealPlannerView })));
const WelfareSchemesView = lazy(() => import('./components/WelfareSchemesView').then(m => ({ default: m.WelfareSchemesView })));
const HealthFacilitiesView = lazy(() => import('./components/HealthFacilitiesView').then(m => ({ default: m.HealthFacilitiesView })));
const AskAiView = lazy(() => import('./components/AskAiView').then(m => ({ default: m.AskAiView })));
const OrderDeliveryView = lazy(() => import('./components/OrderDeliveryView').then(m => ({ default: m.OrderDeliveryView })));
const ClinicalReportView = lazy(() => import('./components/ClinicalReportView').then(m => ({ default: m.ClinicalReportView })));
const UserReportsView = lazy(() => import('./components/UserReportsView').then(m => ({ default: m.UserReportsView })));
const ResearchPaperView = lazy(() => import('./components/ResearchPaperView').then(m => ({ default: m.ResearchPaperView })));
import { UserProfileModal } from './components/UserProfileModal';
import { AddToPlanModal } from './components/AddToPlanModal';
import { AuthModal } from './components/AuthModal';
import { PregnancyProfileSetupModal } from './components/PregnancyProfileSetupModal';
import { EmergencySosModal } from './components/EmergencySosModal';
import { WaterReminderAlertNotification } from './components/WaterReminderAlertNotification';
import { AiAssistantChatbot } from './components/AiAssistantChatbot';
import { InspirationalBackground } from './components/InspirationalBackground';
import { ExpectantMotherArt } from './components/ExpectantMotherArt';
import { SpeechToastNotice } from './components/SpeechToastNotice';
import { useAppContext } from './context/AppContext';
import { useLanguage } from './services/language_service';
import { voiceService } from './services/voice_service';

import {
  INITIAL_WELFARE_SCHEMES,
  INITIAL_HEALTH_FACILITIES,
  INITIAL_ORDER_PRODUCTS
} from './data/mockData';

export default function App() {
  const {
    activeTab,
    setActiveTab,
    globalLocation,
    setGlobalLocation,
    userProfile,
    setUserProfile,
    updateUserProfile,
    loggedMeals,
    addLoggedMeal,
    deleteLoggedMeal,
    weightRecords,
    addWeightRecord,
    clinicalReports,
    addClinicalReport,
    medications,
    addMedication,
    toggleMedicationTaken,
    resetAllData,
    currentUser,
    isAuthenticated,
    isAuthChecking,
    isAuthModalOpen,
    setIsAuthModalOpen,
    isProfileSetupModalOpen,
    setIsProfileSetupModalOpen,
    handleAuthSuccess,
    saveInitialProfileSetup,
    logout,
    isSosModalOpen,
    setIsSosModalOpen
  } = useAppContext();

  const { t } = useLanguage();
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [showSourcesModal, setShowSourcesModal] = useState(false);

  // Ensure speech synthesis voices are loaded asynchronously when the app initializes (browser quirk)
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  // Automatically cancel all active voice speech whenever user switches navigation tabs or closes dialogs
  useEffect(() => {
    voiceService.stopSpeaking();
  }, [activeTab, isProfileModalOpen, isAuthModalOpen, isProfileSetupModalOpen, isSosModalOpen]);

  // Initial Auth Verification Loading Screen (Requirement 5: Show a loading screen while checking authentication status)
  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#223030] flex flex-col items-center justify-center p-4 text-[#EFEFE9]">
        <div className="w-16 h-16 rounded-3xl bg-[#523D35] border-2 border-[#BBA58F]/40 flex items-center justify-center font-black text-2xl text-[#EFEFE9] mb-4 shadow-xl animate-pulse">
          P
        </div>
        <h2 className="text-xl font-bold tracking-tight text-[#EFEFE9]">
          PregNutri <span className="text-[#BBA58F]">AI</span>
        </h2>
        <p className="text-xs text-[#E8D9CD] mt-2 flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
          <span>{t('app.verifyingSession', 'Verifying secure maternal session...')}</span>
        </p>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#EFEFE9] text-[#223030] antialiased font-sans overflow-x-hidden">
      {/* Inspirational Sunrise Silhouette Background Layer (Fixed, low opacity, non-blocking) */}
      <InspirationalBackground />

      {/* 1. Dark Earthy Clinical Header with Location Selector, Language Selector & Week Status */}
      <div className="relative z-10 flex flex-col flex-1">
        <Header
          profile={userProfile}
          globalLocation={globalLocation}
          onUpdateLocation={setGlobalLocation}
          onOpenProfile={() => setIsProfileModalOpen(true)}
          onResetData={resetAllData}
          currentUser={currentUser}
          onOpenAuth={() => setIsAuthModalOpen(true)}
          onLogout={logout}
          onOpenSos={() => setIsSosModalOpen(true)}
          activeTab={activeTab}
          onNavigateTab={(tab) => setActiveTab(tab as NavTabId)}
        />

        {/* 2. Primary Module Layout Container (extra bottom padding clears floating AI launcher) */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-24 sm:pb-24">
          {/* Breadcrumb back to Dashboard for subpages */}
          {isAuthenticated && activeTab !== 'dashboard' && (
            <div className="mb-5 flex items-center justify-between bg-white/80 backdrop-blur-md px-4 py-3 rounded-2xl border border-[#959D90]/35 shadow-xs">
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className="inline-flex items-center gap-2.5 text-xs font-black text-[#523D35] hover:text-[#223030] transition cursor-pointer group"
                title="Return to Main Dashboard"
              >
                <span className="w-7 h-7 rounded-xl bg-[#523D35] text-[#EFEFE9] flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform shadow-2xs">
                  ←
                </span>
                <span>
                  {t('dashboard.backToDashboard', 'Back to Dashboard')}
                </span>
              </button>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#523D35] bg-[#E8D9CD] px-2.5 py-1 rounded-full uppercase tracking-wider hidden sm:inline">
                  {t('app.maternalServices', 'PregNutri AI Maternal Services')}
                </span>
              </div>
            </div>
          )}
          {!isAuthenticated ? (
            <div className="flex flex-col items-center justify-center py-16 text-center max-w-xl mx-auto backdrop-blur-[15px] saturate-[180%] bg-white/70 p-8 sm:p-10 rounded-3xl border border-white/60 shadow-2xl animate-in fade-in relative overflow-hidden">
              <div className="w-32 h-36 sm:w-40 sm:h-44 mb-3 relative flex items-center justify-center">
                <ExpectantMotherArt className="w-full h-full object-contain filter drop-shadow-xl" />
              </div>
              <span className="px-3.5 py-1 rounded-full text-[10px] font-black bg-[#E8D9CD] text-[#523D35] border border-[#BBA58F]/40 uppercase tracking-wider mb-2">
                {t('app.portalBadge', 'Maternal Healthcare Portal')}
              </span>
              <h2 className="text-2xl font-black text-[#223030] tracking-tight">{t('app.welcomeTitle', 'Welcome to PregNutri AI')}</h2>
              <p className="text-xs text-[#523D35] mt-2.5 leading-relaxed max-w-md">
                {t('app.welcomeDesc', 'Sign in or create your maternal account to access personalized ICMR-NIN nutrition recommendations, regional meal plans, pregnancy tracking, and clinical reports.')}
              </p>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="mt-6 px-7 py-3.5 rounded-2xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold transition shadow-lg hover:shadow-xl cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Sparkles className="w-4 h-4 text-[#BBA58F]" />
                <span>{t('app.signInOrCreate', 'Sign In or Create Account')}</span>
              </button>
            </div>
          ) : (
          <Suspense fallback={
            <div className="flex items-center justify-center py-20 text-xs font-bold text-[#523D35]">
              <span className="w-4 h-4 mr-2 rounded-full border-2 border-[#BBA58F] border-t-[#223030] animate-spin" />
              <span>{t('app.loadingView', 'Loading...')}</span>
            </div>
          }>
            {activeTab === 'dashboard' && (
              <DashboardView
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenProfile={() => setIsProfileModalOpen(true)}
              />
            )}

            {activeTab === 'food-scanner' && (
              <FoodScannerView
                profile={userProfile}
                loggedMeals={loggedMeals}
                globalLocation={globalLocation}
                onSaveMeal={addLoggedMeal}
                onDeleteMeal={deleteLoggedMeal}
                onNavigateTab={(tab) => setActiveTab(tab as NavTabId)}
              />
            )}

            {(activeTab === 'food-database' || activeTab === 'recipes') && (
              <FoodDatabaseView onOpenProfile={() => setIsProfileModalOpen(true)} />
            )}

            {activeTab === 'meal-planner' && (
              <MealPlannerView />
            )}

            {activeTab === 'welfare-schemes' && (
              <WelfareSchemesView
                schemes={INITIAL_WELFARE_SCHEMES}
                globalLocation={globalLocation}
              />
            )}

            {activeTab === 'health-facilities' && (
              <HealthFacilitiesView
                facilities={INITIAL_HEALTH_FACILITIES}
                globalLocation={globalLocation}
                onUpdateLocation={setGlobalLocation}
              />
            )}

            {activeTab === 'ask-ai' && (
              <AskAiView
                profile={userProfile}
                globalLocation={globalLocation}
              />
            )}

            {activeTab === 'order-delivery' && (
              <OrderDeliveryView
                products={INITIAL_ORDER_PRODUCTS}
                globalLocation={globalLocation}
              />
            )}

            {activeTab === 'reports' && (
              <UserReportsView
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}

            {activeTab === 'clinical-report' && (
              <ClinicalReportView
                profile={userProfile}
                weightRecords={weightRecords}
                clinicalReports={clinicalReports}
                medications={medications}
                onAddWeightRecord={addWeightRecord}
                onAddClinicalReport={addClinicalReport}
                onToggleMedicationTaken={toggleMedicationTaken}
                onAddMedication={addMedication}
              />
            )}

            {activeTab === 'research-paper' && (
              <ResearchPaperView />
            )}
          </Suspense>
        )}
      </main>

      {/* 4. Professional Clinical Footer in Deep Charcoal Green */}
      <footer className="border-t border-[#523D35]/30 bg-[#223030] py-7 text-center text-xs text-[#E8D9CD]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-[#EFEFE9] tracking-tight text-sm">PregNutri AI</span>
            <span className="text-[#BBA58F]">•</span>
            <button
              type="button"
              onClick={() => setShowSourcesModal(true)}
              className="text-[#BBA58F] hover:text-[#EFEFE9] underline font-semibold cursor-pointer"
            >
              {t('footer.sources', 'Sources')}
            </button>
          </div>
          <p className="text-[11px] text-[#E8D9CD]/90 max-w-xl text-center sm:text-right leading-relaxed">
            {t('footer.disclaimer', 'This app gives general guidance and does not replace your doctor.')}
          </p>
        </div>
      </footer>

      {showSourcesModal && (
        <div className="fixed inset-0 z-50 bg-[#223030]/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#EFEFE9] text-[#223030] rounded-3xl max-w-lg w-full p-6 border border-[#959D90]/40 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black">{t('footer.sourcesTitle', 'Reference Sources')}</h3>
              <button
                type="button"
                onClick={() => setShowSourcesModal(false)}
                className="px-2.5 py-1 rounded-lg bg-[#E8D9CD] text-[#223030] text-xs font-bold cursor-pointer"
              >
                {t('action.close', 'Close')}
              </button>
            </div>
            <ul className="space-y-2.5 text-xs text-[#523D35] leading-relaxed">
              <li>
                <strong className="text-[#223030]">IFCT 2017</strong> — Indian Food Composition Tables, National Institute of Nutrition (ICMR-NIN), Hyderabad.{' '}
                <a href="https://www.nin.res.in/ebooks/IFCT2017.pdf" target="_blank" rel="noreferrer noopener" className="underline font-semibold">nin.res.in</a>
              </li>
              <li>
                <strong className="text-[#223030]">ICMR-NIN RDA (2020/2024)</strong> — Nutrient Requirements &amp; Dietary Guidelines for Indians (Pregnancy &amp; Lactation).{' '}
                <a href="https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI07052024P.pdf" target="_blank" rel="noreferrer noopener" className="underline font-semibold">nin.res.in</a>
              </li>
              <li>
                <strong className="text-[#223030]">IOM / NAM (2009)</strong> — Weight Gain During Pregnancy: Reexamining the Guidelines.{' '}
                <a href="https://www.ncbi.nlm.nih.gov/books/NBK32813/" target="_blank" rel="noreferrer noopener" className="underline font-semibold">ncbi.nlm.nih.gov</a>
              </li>
              <li>
                <strong className="text-[#223030]">WHO Maternal Care</strong> — Recommendations on Antenatal Care for a Positive Pregnancy Experience.{' '}
                <a href="https://www.who.int/publications/i/item/9789241549912" target="_blank" rel="noreferrer noopener" className="underline font-semibold">who.int</a>
              </li>
            </ul>
            <p className="text-[11px] text-[#523D35] pt-2 border-t border-[#959D90]/30">
              {t('footer.disclaimer', 'This app gives general guidance and does not replace your doctor.')}
            </p>
          </div>
        </div>
      )}

      {/* 5. User Profile Editing Modal */}
      <UserProfileModal
        profile={userProfile}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={updateUserProfile}
      />

      {/* 6. Global Add to Plan Modal */}
      <AddToPlanModal />

      {/* 7. Authentication Modal (Login / Sign Up / Forgot Password) */}
      <AuthModal
        isOpen={isAuthModalOpen || !isAuthenticated}
        onClose={() => isAuthenticated && setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
        canDismiss={isAuthenticated}
        pendingUser={currentUser && (!currentUser.phoneVerified || currentUser.onboardingStatus === 'phone_verification_pending') ? currentUser : undefined}
      />

      {/* 8. Initial Pregnancy Profile Setup Modal */}
      <PregnancyProfileSetupModal
        isOpen={isProfileSetupModalOpen}
        onClose={() => setIsProfileSetupModalOpen(false)}
        onSaveProfile={saveInitialProfileSetup}
        initialName={currentUser?.name || userProfile.name}
        initialEmailOrPhone={currentUser?.emailOrPhone || userProfile.mobileNumber || userProfile.email}
        initialProfile={userProfile}
      />

      {/* Emergency SOS Modal */}
      <EmergencySosModal
        isOpen={isSosModalOpen}
        onClose={() => setIsSosModalOpen(false)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onNavigateFacilities={() => setActiveTab('health-facilities')}
      />

      {/* 11. Scheduled Water Intake Alert Notification Banner */}
      <WaterReminderAlertNotification />

      {/* 12. Floating AI Assistant Chatbot Panel & Persistent Launcher */}
      <AiAssistantChatbot />

      {/* 13. Multilingual Speech Toast Notice */}
      <SpeechToastNotice />
      </div>
    </div>
  );
}
