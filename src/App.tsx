import React, { useState, useEffect } from 'react';
import { ShieldAlert, Phone, Lock, Baby, Sparkles } from 'lucide-react';
import { Header } from './components/Header';
import { MainNavigation, NavTabId } from './components/MainNavigation';
import { DashboardView } from './components/DashboardView';
import { FoodScannerView } from './components/FoodScannerView';
import { FoodDatabaseView } from './components/FoodDatabaseView';
import { RecipesView } from './components/RecipesView';
import { MealPlannerView } from './components/MealPlannerView';
import { WelfareSchemesView } from './components/WelfareSchemesView';
import { HealthFacilitiesView } from './components/HealthFacilitiesView';
import { AskAiView } from './components/AskAiView';
import { OrderDeliveryView } from './components/OrderDeliveryView';
import { ClinicalReportView } from './components/ClinicalReportView';
import { UserReportsView } from './components/UserReportsView';
import { ResearchPaperView } from './components/ResearchPaperView';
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
          <span>Verifying secure maternal session...</span>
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

        {/* 2. Primary Module Layout Container (Navigation consolidated into Dashboard Quick Access) */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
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
                  PregNutri AI Maternal Services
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
                Maternal Healthcare Portal
              </span>
              <h2 className="text-2xl font-black text-[#223030] tracking-tight">Welcome to PregNutri AI</h2>
              <p className="text-xs text-[#523D35] font-semibold mt-1">
                ಕ್ಲಾಸಿಕ್ ತಾಯಿಯ ಪೋಷಕಾಂಶ ಮತ್ತು ಸ್ಮಾರ್ಟ್ ದಿನಚರಿ ಒಡನಾಡಿ
              </p>
              <p className="text-xs text-[#523D35] mt-2.5 leading-relaxed max-w-md">
                Sign in or create your maternal account to access personalized ICMR-NIN nutrition recommendations, regional meal plans, pregnancy tracking, and clinical reports.
              </p>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="mt-6 px-7 py-3.5 rounded-2xl bg-[#223030] hover:bg-[#523D35] text-[#EFEFE9] text-xs font-bold transition shadow-lg hover:shadow-xl cursor-pointer flex items-center gap-2 transform hover:-translate-y-0.5 active:translate-y-0"
              >
                <Sparkles className="w-4 h-4 text-[#BBA58F]" />
                <span>Sign In or Create Account</span>
              </button>
            </div>
          ) : (
          <>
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
              <FoodDatabaseView />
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
          </>
        )}
      </main>

      {/* 4. Professional Clinical Footer in Deep Charcoal Green */}
      <footer className="border-t border-[#523D35]/30 bg-[#223030] py-8 text-center text-xs text-[#E8D9CD]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-[#EFEFE9] tracking-tight text-sm">PregNutri AI</span>
            <span className="text-[#BBA58F]">•</span>
            <span className="text-[#BBA58F] font-semibold">
              Clinical Maternal Nutrition &amp; Smart Logs Companion
            </span>
          </div>
          <p className="text-[11px] text-[#E8D9CD]/80 max-w-xl text-center sm:text-right leading-relaxed">
            Medical nutrition standards aligned with ICMR-NIN 2020 Maternal Guidelines &amp; NHM Digital Health Stack. Always consult your attending obstetrician for personalized clinical care.
          </p>
        </div>
      </footer>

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
