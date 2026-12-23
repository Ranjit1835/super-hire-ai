import { lazy, Suspense, useEffect, useLayoutEffect, type ComponentType } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import { applyThemeForPath } from "@/lib/paper-routes";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import Landing from "./pages/Landing";
import { AppHeader, AppFooter } from "./components/layout/AppChrome";
import { ReferralCapture } from "./components/ReferralCapture";
import { StudioFAB } from "./components/StudioFAB";
import { StudioOnboardingTooltip } from "./components/StudioOnboardingTooltip";
import { B2B_ENABLED } from "./lib/config";
import { routeElements, v1Routes } from "./b2b/routes";
import { AccessGate } from "./b2b/access/AccessGate";
import { PasswordChangeGate } from "./components/PasswordChangeGate";
import { PendingInvites } from "./b2b/access/PendingInvites";
import { ConsentGate } from "./components/ConsentGate";

/**
 * lazy() for pre-rendered public pages. Once preload() has resolved the chunk, the page renders
 * synchronously, so hydrating its pre-rendered HTML never suspends (a suspended boundary that gets
 * an update — e.g. from AuthProvider — would throw React #421 and fall back to the spinner).
 */
function preloadable<P extends object = object>(factory: () => Promise<{ default: ComponentType<P> }>) {
  let loaded: ComponentType<P> | null = null;
  const preload = () => factory().then((m) => { loaded = m.default; return m; });
  const Lazy = lazy(preload) as unknown as ComponentType<P>;
  const Page = (props: P) => { const C = loaded ?? Lazy; return <C {...props} />; };
  Page.preload = preload;
  return Page;
}

const Auth = lazy(() => import("./pages/Auth"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const OtpVerification = lazy(() => import("./pages/OtpVerification"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const MyServices = lazy(() => import("./pages/MyServices"));
const AdminServiceOrders = lazy(() => import("./pages/AdminServiceOrders"));
const AdminReferralPayouts = lazy(() => import("./pages/AdminReferralPayouts"));
const Analysis = lazy(() => import("./pages/Analysis"));
const FixResume = lazy(() => import("./pages/FixResume"));
const GuestAnalysis = lazy(() => import("./pages/GuestAnalysis"));
const ResetPassword = lazy(() => import("./pages/ResetPassword"));
const ResumeBuilder = lazy(() => import("./pages/ResumeBuilder"));
const NotFound = lazy(() => import("./pages/NotFound"));
const CollegePlacement = preloadable(() => import("./pages/CollegePlacement"));
const Leaderboard = lazy(() => import("./pages/Leaderboard"));
const VoiceInterview = lazy(() => import("./pages/VoiceInterview"));
const StudioPage = lazy(() => import("./features/studio/pages/StudioPage"));
const StudioPaywallPage = lazy(() => import("./features/studio/pages/StudioPaywallPage"));
const StudioSharedPage = lazy(() => import("./features/studio/pages/StudioSharedPage"));
const ATSChecker = preloadable(() => import("./pages/ATSChecker"));
const ResumeChecker = preloadable(() => import("./pages/ResumeChecker"));
const JobMatchChecker = preloadable(() => import("./pages/JobMatchChecker"));
const CvChecker = preloadable(() => import("./pages/CvChecker"));
const RoleChecker = preloadable(() => import("./pages/RoleChecker"));
const Pricing = preloadable(() => import("./pages/Pricing"));
const About = preloadable(() => import("./pages/About"));
const Privacy = preloadable(() => import("./pages/Privacy"));
const ProfileService = preloadable(() => import("./pages/ProfileService"));
const Policy = preloadable(() => import("./pages/Policy"));
const Account = lazy(() => import("./pages/Account"));
const Blog = preloadable(() => import("./pages/Blog"));
const BlogPost = preloadable(() => import("./pages/BlogPost"));
const AdminOrgsPage = lazy(() => import("./b2b/admin/AdminOrgsPage"));
const AdminUsagePage = lazy(() => import("./b2b/admin/AdminUsagePage"));
const SuperAdminCosts = lazy(() => import("./features/b2b/pages/SuperAdminCosts"));
const SuperAdminEnquiries = lazy(() => import("./features/b2b/pages/SuperAdminEnquiries"));
const OrgLeads = lazy(() => import("./features/b2b/pages/OrgLeads"));
const PublicTest = lazy(() => import("./features/b2b/pages/PublicTest"));
const OrgLayout = lazy(() => import("./features/b2b/pages/OrgLayout").then((m) => ({ default: m.OrgLayout })));
const InviteAccept = lazy(() => import("./features/b2b/pages/InviteAccept"));
const OrgModules = lazy(() => import("./features/b2b/pages/OrgModules"));
const ModuleEditor = lazy(() => import("./features/b2b/pages/ModuleEditor"));
import { B2CGuard } from "./features/b2b/components/B2CGuard";
import { MfaGate } from "./features/b2b/components/MfaGate";
const InterviewRoom = lazy(() => import("./features/b2b/pages/InterviewRoom"));
const StudentReport = lazy(() => import("./features/b2b/pages/StudentReport"));
// Dev-only in-memory preview of the demo dashboard (tree-shaken out of production builds).
const DemoPreview = import.meta.env.DEV ? lazy(() => import("./features/b2b/dev/DemoPreview")) : null;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
    },
  },
});

const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
  </div>
);

/** Old pilot pages that the college portal replaced: same org, the matching /c page. */
function ToCollege({ to = "students" }: { to?: "students" | "analytics" | "students/import" }) {
  const { orgId = "" } = useParams();
  const path = to === "analytics" ? `/c/${orgId}/analytics` : to === "students/import" ? `/c/${orgId}/students/import` : `/c/${orgId}/students`;
  return <Navigate to={path} replace />;
}

// R3.2: B2C pages with pricing, paywalls, upgrades or checkout send signed-in B2B members to their portal.
function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<B2CGuard><Landing /></B2CGuard>} />
      <Route path="/auth" element={<Auth />} />
      <Route path="/auth/callback" element={<AuthCallback />} />
      <Route path="/verify-otp" element={<OtpVerification />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/analysis/guest/:token" element={<GuestAnalysis />} />
      <Route path="/dashboard" element={<B2CGuard><ProtectedRoute><Dashboard /></ProtectedRoute></B2CGuard>} />
      <Route path="/services" element={<B2CGuard><ProtectedRoute><MyServices /></ProtectedRoute></B2CGuard>} />
      <Route path="/admin/service-orders" element={<ProtectedRoute><AdminServiceOrders /></ProtectedRoute>} />
      <Route path="/admin/referral-payouts" element={<ProtectedRoute><AdminReferralPayouts /></ProtectedRoute>} />
      <Route path="/analysis/:id" element={<B2CGuard><ProtectedRoute><Analysis /></ProtectedRoute></B2CGuard>} />
      <Route path="/fix/guest/:token" element={<B2CGuard><FixResume /></B2CGuard>} />
      <Route path="/fix/:id" element={<B2CGuard><ProtectedRoute><FixResume /></ProtectedRoute></B2CGuard>} />
      <Route path="/build-resume" element={<B2CGuard><ProtectedRoute><ResumeBuilder /></ProtectedRoute></B2CGuard>} />
      {/* The typed mock interview was retired: interviews are voice only. */}
      <Route path="/mock-interview" element={<Navigate to="/voice-interview" replace />} />
      <Route path="/ats-checker" element={<B2CGuard><ATSChecker /></B2CGuard>} />
      <Route path="/resume-checker" element={<B2CGuard><ResumeChecker /></B2CGuard>} />
      <Route path="/resume-job-match" element={<B2CGuard><JobMatchChecker /></B2CGuard>} />
      <Route path="/cv-checker" element={<B2CGuard><CvChecker /></B2CGuard>} />
      <Route path="/resume-checker/:role" element={<B2CGuard><RoleChecker /></B2CGuard>} />
      <Route path="/pricing" element={<B2CGuard><Pricing /></B2CGuard>} />
      <Route path="/linkedin-profile-makeover" element={<B2CGuard><ProfileService path="/linkedin-profile-makeover" /></B2CGuard>} />
      <Route path="/naukri-profile-optimization" element={<B2CGuard><ProfileService path="/naukri-profile-optimization" /></B2CGuard>} />
      <Route path="/terms" element={<Policy kind="terms" />} />
      <Route path="/refund-policy" element={<Policy kind="refund" />} />
      <Route path="/contact" element={<Policy kind="contact" />} />
      <Route path="/about" element={<About />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/account" element={<ProtectedRoute><Account /></ProtectedRoute>} />
      <Route path="/blog" element={<Blog />} />
      <Route path="/blog/:slug" element={<BlogPost />} />
      <Route path="/college-placement" element={<B2CGuard><CollegePlacement /></B2CGuard>} />
      <Route path="/leaderboard" element={<Leaderboard />} />
      {/* Retired pages: keep old links working. */}
      <Route path="/reels-campaign" element={<Navigate to="/" replace />} />
      <Route path="/weekly-stats" element={<Navigate to="/dashboard" replace />} />
      <Route path="/voice-interview" element={<B2CGuard><ProtectedRoute><VoiceInterview /></ProtectedRoute></B2CGuard>} />
      <Route path="/studio" element={<B2CGuard><ProtectedRoute><StudioPaywallPage /></ProtectedRoute></B2CGuard>} />
      <Route path="/studio/:resumeId" element={<B2CGuard><ProtectedRoute><StudioPage /></ProtectedRoute></B2CGuard>} />
      <Route path="/studio/shared/:shareToken" element={<StudioSharedPage />} />
      {/* Institution enquiries come from the B2C college page, so the inbox stays on with B2B off. */}
      <Route path="/admin/enquiries" element={<ProtectedRoute><MfaGate><SuperAdminEnquiries /></MfaGate></ProtectedRoute>} />
      {/* B2B: institutions. Only registered when VITE_B2B_ENABLED=true (off in production). */}
      {B2B_ENABLED && (
        <>
          <Route path="/admin/orgs" element={<ProtectedRoute><MfaGate><AdminOrgsPage /></MfaGate></ProtectedRoute>} />
          <Route path="/admin/usage" element={<ProtectedRoute><MfaGate><AdminUsagePage /></MfaGate></ProtectedRoute>} />
          {routeElements(v1Routes)}
          <Route path="/admin/costs" element={<ProtectedRoute><MfaGate><SuperAdminCosts /></MfaGate></ProtectedRoute>} />
          {/* The pilot portal: only interview modules and leads live here now; the rest moved to /c (one portal per role). */}
          <Route path="/org" element={<Navigate to="/c" replace />} />
          <Route path="/org/:orgId" element={<ProtectedRoute><OrgLayout /></ProtectedRoute>}>
            <Route index element={<ToCollege />} />
            <Route path="dashboard" element={<ToCollege to="analytics" />} />
            <Route path="students/:userId" element={<ToCollege />} />
            <Route path="modules" element={<OrgModules />} />
            <Route path="modules/:moduleId" element={<ModuleEditor />} />
            <Route path="invites" element={<ToCollege />} />
            <Route path="leads" element={<OrgLeads />} />
            <Route path="import" element={<ToCollege to="students/import" />} />
          </Route>
          <Route path="/invite/:token" element={<InviteAccept />} />
          <Route path="/test/:slug" element={<PublicTest />} />
          <Route path="/learn" element={<Navigate to="/learn/v1" replace />} />
          <Route path="/learn/interview/:moduleId" element={<ProtectedRoute><InterviewRoom /></ProtectedRoute>} />
          <Route path="/learn/report/:interviewId" element={<ProtectedRoute><StudentReport /></ProtectedRoute>} />
        </>
      )}
      {DemoPreview && <Route path="/dev/b2b-demo/*" element={<DemoPreview />} />}
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

/** Load the code for a pre-rendered page before hydrating it (see preloadable). */
export function preloadPublicPage(pathname: string): Promise<unknown> {
  const p = pathname.replace(/\/+$/, "") || "/";
  const page =
    p === "/ats-checker" ? ATSChecker :
    p === "/resume-checker" ? ResumeChecker :
    p === "/resume-job-match" ? JobMatchChecker :
    p === "/cv-checker" ? CvChecker :
    p.startsWith("/resume-checker/") ? RoleChecker :
    p === "/pricing" ? Pricing :
    p === "/linkedin-profile-makeover" || p === "/naukri-profile-optimization" ? ProfileService :
    p === "/terms" || p === "/refund-policy" || p === "/contact" ? Policy :
    p === "/about" ? About :
    p === "/privacy" ? Privacy :
    p === "/college-placement" ? CollegePlacement :
    p === "/blog" ? Blog :
    p.startsWith("/blog/") ? BlogPost : null;
  return page ? page.preload().catch(() => undefined) : Promise.resolve();
}

/** Everything inside the router. Shared with src/entry-server.tsx, which renders it at build time. */
/** Keeps the document's theme in step with the route (paper for consumer pages, dark for B2B). */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;
function ThemeSync() {
  const { pathname } = useLocation();
  useIsoLayoutEffect(() => { applyThemeForPath(pathname); }, [pathname]);
  return null;
}

export function AppContent() {
  return (
    <AuthProvider>
      <ErrorBoundary>
        <ThemeSync />
        <AccessGate />
        <PasswordChangeGate />
        <ConsentGate />
        <PendingInvites />
        <ReferralCapture />
        <AppHeader />
        <Suspense fallback={<PageLoader />}>
          <AppRoutes />
        </Suspense>
        <AppFooter />
        <StudioFAB />
        <StudioOnboardingTooltip />
      </ErrorBoundary>
    </AuthProvider>
  );
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        {children}
      </TooltipProvider>
    </QueryClientProvider>
  );
}

const App = () => (
  <AppProviders>
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  </AppProviders>
);

export default App;
