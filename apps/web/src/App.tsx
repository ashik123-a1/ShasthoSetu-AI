import React, { Suspense, lazy, useMemo, useState } from "react";
import { MotionConfig } from "motion/react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell, GlobalCursorGlow, ToastProvider, useToast, type PillTabItem } from "./components/ui";
import { AppErrorBoundary } from "./components/common/AppErrorBoundary";
import { HomeSectionRail } from "./components/layout/HomeSectionRail";
import { FloatingSupportWidget } from "./components/support/FloatingSupportWidget";
import { ShasthoSetuParticlePreloader } from "./components/common/ShasthoSetuParticlePreloader";
import { AuthProvider } from "./lib/authContext";
import { I18nProvider, useI18n } from "./lib/i18n";
import { PreferencesProvider, usePreferences } from "./lib/preferences";
import type { AppRole } from "./lib/roleNavigation";
import { RequireRole } from "./components/auth/RequireRole";
import { PublicHomePage } from "./pages/PublicHomePage";
import { PublicCareMapPage } from "./pages/PublicCareMapPage";
import { PcosFeaturePage } from "./pages/PcosFeaturePage";
import { PrescriptionOcrFeaturePage } from "./pages/PrescriptionOcrFeaturePage";
import { PediatricRashFeaturePage } from "./pages/PediatricRashFeaturePage";
import { LoginPage } from "./pages/LoginPage";
import { DevDesignSystemPage } from "./pages/DevDesignSystemPage";

// Code-split heavy portals, research studio, 3D labs & secondary routes for fast initial load
const BloodConnectPage = lazy(() => import("./pages/BloodConnectPage").then((m) => ({ default: m.BloodConnectPage })));
const FindCarePage = lazy(() => import("./pages/FindCarePage").then((m) => ({ default: m.FindCarePage })));
const PublicDoctorsPage = lazy(() => import("./pages/PublicDoctorsPage").then((m) => ({ default: m.PublicDoctorsPage })));
const PublicConsultationsPage = lazy(() =>
  import("./pages/PublicConsultationsPage").then((m) => ({ default: m.PublicConsultationsPage }))
);
const PublicServicesPage = lazy(() => import("./pages/PublicServicesPage").then((m) => ({ default: m.PublicServicesPage })));
const PublicResearchPage = lazy(() => import("./pages/PublicResearchPage").then((m) => ({ default: m.PublicResearchPage })));
const ResearchModelDetailPage = lazy(() =>
  import("./pages/ResearchModelDetailPage").then((m) => ({ default: m.ResearchModelDetailPage }))
);
const HealthJournalPage = lazy(() => import("./pages/HealthJournalPage").then((m) => ({ default: m.HealthJournalPage })));
const PublicAboutPage = lazy(() => import("./pages/PublicAboutPage").then((m) => ({ default: m.PublicAboutPage })));
const ViralRashFeaturePage = lazy(() =>
  import("./pages/ViralRashFeaturePage").then((m) => ({ default: m.ViralRashFeaturePage }))
);
const BanglaVoiceFeaturePage = lazy(() =>
  import("./pages/BanglaVoiceFeaturePage").then((m) => ({ default: m.BanglaVoiceFeaturePage }))
);
const AiAssistantPage = lazy(() => import("./pages/AiAssistantPage").then((m) => ({ default: m.AiAssistantPage })));
const PrescriptionOcrStudioPage = lazy(() =>
  import("./pages/PrescriptionOcrStudioPage").then((m) => ({ default: m.PrescriptionOcrStudioPage }))
);
const RegisterPage = lazy(() => import("./pages/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const DoctorApplyPage = lazy(() => import("./pages/DoctorApplyPage").then((m) => ({ default: m.DoctorApplyPage })));
const AccessDeniedPage = lazy(() => import("./pages/AccessDeniedPage").then((m) => ({ default: m.AccessDeniedPage })));
const PatientPortalPage = lazy(() => import("./pages/PatientPortalPage").then((m) => ({ default: m.PatientPortalPage })));
const DoctorPortalPage = lazy(() => import("./pages/DoctorPortalPage").then((m) => ({ default: m.DoctorPortalPage })));
const AdminPortalPage = lazy(() => import("./pages/AdminPortalPage").then((m) => ({ default: m.AdminPortalPage })));
const SupportPortalPage = lazy(() => import("./pages/SupportPortalPage").then((m) => ({ default: m.SupportPortalPage })));

function RouteLoadingFallback() {
  return (
    <div className="min-h-screen bg-[#040a18] text-slate-200 flex items-center justify-center p-8">
      <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-cyan-500/30 bg-[#071229]">
        <span className="w-4 h-4 rounded-full border-2 border-cyan-400 border-t-transparent animate-spin" />
        <span className="text-xs font-mono tracking-wide text-cyan-200">Loading ShasthoSetu AI module...</span>
      </div>
    </div>
  );
}

function DevGalleryShellWrapper() {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [activeRole, setActiveRole] = useState<AppRole>("PATIENT");
  const [activeTabId, setActiveTabId] = useState("overview");
  const [offlineSimulated, setOfflineSimulated] = useState(false);

  const navTabs = useMemo<PillTabItem[]>(
    () => [
      { id: "overview", label: t("tabs.overview") },
      { id: "tables", label: t("tabs.tables") },
      { id: "badges", label: t("tabs.badges") },
      { id: "states", label: t("tabs.states") },
    ],
    [t]
  );

  return (
    <AppShell
      activeRole={activeRole}
      onChangeRole={setActiveRole}
      navTabs={navTabs}
      activeTabId={activeTabId}
      onSelectTab={setActiveTabId}
      offlineSimulated={offlineSimulated}
      onTriggerSampleToast={() =>
        pushToast({
          title: t("modal.sampleToastTitle"),
          description: t("modal.sampleToastDesc"),
          tone: "success",
        })
      }
    >
      <DevDesignSystemPage
        activeRole={activeRole}
        onChangeRole={setActiveRole}
        activeTabId={activeTabId}
        offlineSimulated={offlineSimulated}
        onToggleOffline={() => setOfflineSimulated((v) => !v)}
      />
    </AppShell>
  );
}

function AppRoutes() {
  const { motionPaused, preloaderOpen, preloaderReplayNonce, completePreloader } = usePreferences();

  return (
    <MotionConfig reducedMotion={motionPaused ? "always" : "user"}>
      <ShasthoSetuParticlePreloader
        isOpen={preloaderOpen}
        replayNonce={preloaderReplayNonce}
        onComplete={completePreloader}
      />
      <HomeSectionRail />
      <GlobalCursorGlow />
      <FloatingSupportWidget />
      <AppErrorBoundary>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Routes>
        {/* Public Routes (Home & /features/* untouched) */}
        <Route path="/" element={<PublicHomePage />} />
        <Route path="/blood-connect" element={<BloodConnectPage />} />
        <Route path="/find-care" element={<FindCarePage />} />
        <Route path="/doctors" element={<PublicDoctorsPage />} />
        <Route path="/doctors/:doctorId" element={<PublicDoctorsPage />} />
        <Route path="/care-map" element={<PublicCareMapPage />} />
        <Route path="/features/pcos" element={<PcosFeaturePage />} />
        <Route path="/features/viral-rash" element={<ViralRashFeaturePage />} />
        <Route path="/features/prescription-ocr" element={<PrescriptionOcrFeaturePage />} />
        <Route path="/features/bangla-voice" element={<BanglaVoiceFeaturePage />} />
        <Route path="/features/pediatric-rash" element={<PediatricRashFeaturePage />} />
        <Route path="/consultations" element={<PublicConsultationsPage />} />
        <Route path="/services" element={<PublicServicesPage />} />
        <Route path="/services/ai-assistant" element={<AiAssistantPage />} />
        <Route path="/services/prescription-ocr" element={<PrescriptionOcrStudioPage />} />
        <Route path="/research" element={<PublicResearchPage />} />
        <Route path="/research/:modelSlug" element={<ResearchModelDetailPage />} />
        <Route path="/journal" element={<HealthJournalPage />} />
        <Route path="/about" element={<PublicAboutPage />} />

        {/* Auth & Onboarding Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/doctor-apply" element={<DoctorApplyPage />} />
        <Route path="/access-denied" element={<AccessDeniedPage />} />

        {/* Patient Portal (Strict RBAC: PATIENT) */}
        <Route path="/patient" element={<Navigate to="/patient/dashboard" replace />} />
        <Route path="/patient/dashboard" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="dashboard" /></RequireRole>} />
        <Route path="/patient/doctors" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="doctors" /></RequireRole>} />
        <Route path="/patient/appointments" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="appointments" /></RequireRole>} />
        <Route path="/patient/consultations" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="consultations" /></RequireRole>} />
        <Route path="/patient/payments" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="payments" /></RequireRole>} />
        <Route path="/patient/receipts/:paymentId" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="receipt" /></RequireRole>} />
        <Route path="/patient/records" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="records" /></RequireRole>} />
        <Route path="/patient/ai-assistant" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="ai-assistant" /></RequireRole>} />
        <Route path="/patient/ocr-review" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="ocr" /></RequireRole>} />
        <Route path="/patient/prescriptions" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="ocr" /></RequireRole>} />
        <Route path="/patient/medicines" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="medicines" /></RequireRole>} />
        <Route path="/patient/epharma" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="epharma" /></RequireRole>} />
        <Route path="/patient/pcos" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="pcos" /></RequireRole>} />
        <Route path="/patient/pediatric" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="pediatric" /></RequireRole>} />
        <Route path="/patient/dermoped" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="dermoped" /></RequireRole>} />
        <Route path="/patient/diagnostics" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="diagnostics" /></RequireRole>} />
        <Route path="/patient/support" element={<RequireRole allowedRoles={["PATIENT"]}><PatientPortalPage section="support" /></RequireRole>} />

        {/* Doctor Portal (Strict RBAC: DOCTOR + APPROVED gate) */}
        <Route path="/doctor" element={<Navigate to="/doctor/dashboard" replace />} />
        <Route path="/doctor/onboarding-status" element={<RequireRole allowedRoles={["DOCTOR"]} allowPendingDoctor><DoctorPortalPage section="dashboard" /></RequireRole>} />
        <Route path="/doctor/dashboard" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="dashboard" /></RequireRole>} />
        <Route path="/doctor/wallet" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="wallet" /></RequireRole>} />
        <Route path="/doctor/availability" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="availability" /></RequireRole>} />
        <Route path="/doctor/calendar" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="calendar" /></RequireRole>} />
        <Route path="/doctor/appointments" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="appointments" /></RequireRole>} />
        <Route path="/doctor/consultations/:appointmentId" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="workspace" /></RequireRole>} />
        <Route path="/doctor/ai-assistant" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="ai-assistant" /></RequireRole>} />
        <Route path="/doctor/referrals" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="referrals" /></RequireRole>} />
        <Route path="/doctor/profile" element={<RequireRole allowedRoles={["DOCTOR"]}><DoctorPortalPage section="profile" /></RequireRole>} />

        {/* Admin Portal (Strict RBAC: ADMIN) */}
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="dashboard" /></RequireRole>} />
        <Route path="/admin/transactions" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="transactions" /></RequireRole>} />
        <Route path="/admin/doctors" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="doctors" /></RequireRole>} />
        <Route path="/admin/users" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="users" /></RequireRole>} />
        <Route path="/admin/appointments" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="appointments" /></RequireRole>} />
        <Route path="/admin/payments" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="payments" /></RequireRole>} />
        <Route path="/admin/config" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="config" /></RequireRole>} />
        <Route path="/admin/rag" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="rag" /></RequireRole>} />
        <Route path="/admin/rag-governance" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="rag" /></RequireRole>} />
        <Route path="/admin/support" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="support" /></RequireRole>} />
        <Route path="/admin/audit-logs" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="audit" /></RequireRole>} />
        <Route path="/admin/research-registry" element={<RequireRole allowedRoles={["ADMIN"]}><AdminPortalPage section="research" /></RequireRole>} />

        {/* Support Portal (Strict RBAC: SUPPORT + Zero-PHI) */}
        <Route path="/support" element={<Navigate to="/support/dashboard" replace />} />
        <Route path="/support/dashboard" element={<RequireRole allowedRoles={["SUPPORT"]}><SupportPortalPage section="dashboard" /></RequireRole>} />
        <Route path="/support/tickets" element={<RequireRole allowedRoles={["SUPPORT"]}><SupportPortalPage section="tickets" /></RequireRole>} />
        <Route path="/support/faq" element={<RequireRole allowedRoles={["SUPPORT"]}><SupportPortalPage section="faq" /></RequireRole>} />
        <Route path="/support/ai-assistant" element={<RequireRole allowedRoles={["SUPPORT"]}><SupportPortalPage section="ai-assistant" /></RequireRole>} />
        <Route path="/support/profile" element={<RequireRole allowedRoles={["SUPPORT"]}><SupportPortalPage section="tickets" /></RequireRole>} />

        {/* Isolated Developer Design System Gallery */}
        <Route path="/dev/design-system" element={<DevGalleryShellWrapper />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AppErrorBoundary>
    </MotionConfig>
  );
}

export function App({ routerWrapper }: { routerWrapper?: React.ComponentType<{ children: React.ReactNode }> } = {}) {
  const inner = (
    <PreferencesProvider>
      <I18nProvider>
        <AuthProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </AuthProvider>
      </I18nProvider>
    </PreferencesProvider>
  );

  if (routerWrapper) {
    const Wrapper = routerWrapper;
    return <Wrapper>{inner}</Wrapper>;
  }

  return <BrowserRouter>{inner}</BrowserRouter>;
}

export default App;
