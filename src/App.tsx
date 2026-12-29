import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { queryClient, queryPersister, PERSIST_MAX_AGE, CACHE_BUSTER } from "@/lib/queryConfig";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { SettingsProvider } from "@/contexts/SettingsContext";
import { CartProvider } from "@/contexts/CartContext";
import { AdminRoute, TeacherRoute, StudentRoute, ProtectedRoute } from "@/components/auth/RoleRoutes";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";

// Public pages
import Index from "./pages/Index";
import Stages from "./pages/Stages";
import StageDetail from "./pages/StageDetail";
import SubjectDetail from "./pages/SubjectDetail";
import Subjects from "./pages/Subjects";
import LessonPage from "./pages/LessonPage";
import Plans from "./pages/Plans";
import Download from "./pages/Download";
import { OfflineLessons, OfflineLessonReader } from "./pages/OfflineLessons";
import { RouteSeo } from "./components/seo/RouteSeo";
import { OfflineBanner } from "./components/offline/OfflineBanner";
import Guide from "./pages/Guide";
import Account from "./pages/Account";
import LandingPreview from "./pages/LandingPreview";
import Landing from "./pages/Landing";
import LandingIndex from "./pages/landing/LandingIndex";
import LandingV1 from "./pages/landing/LandingV1";
import LandingV2 from "./pages/landing/LandingV2";
import LandingV3 from "./pages/landing/LandingV3";
import LandingV4 from "./pages/landing/LandingV4";
import LandingV5 from "./pages/landing/LandingV5";
import LandingV6 from "./pages/landing/LandingV6";
import LandingV7 from "./pages/landing/LandingV7";
import LandingV8 from "./pages/landing/LandingV8";
import LandingV9 from "./pages/landing/LandingV9";
import LandingV10 from "./pages/landing/LandingV10";
import NotFound from "./pages/NotFound";
import PublicMarketplace from "./pages/PublicMarketplace";
import PublicCoursePreview from "./pages/PublicCoursePreview";
import TeacherApplication from "./pages/TeacherApplication";
import VerifyCertificate from "./pages/VerifyCertificate";
import Instructors from "./pages/Instructors";

// Legal pages
import TermsPage from "./pages/legal/TermsPage";
import PrivacyPage from "./pages/legal/PrivacyPage";
import RefundPolicyPage from "./pages/legal/RefundPolicyPage";
import CertificatePolicyPage from "./pages/legal/CertificatePolicyPage";

// Auth pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ResetPassword from "./pages/auth/ResetPassword";
import AcceptInvite from "./pages/auth/AcceptInvite";
import AuthBridge from "./pages/auth/AuthBridge";
import AccessDenied from "./pages/AccessDenied";
import TeacherProfilePublic from "./pages/TeacherProfilePublic";

// Student pages
import StudentLayout from "./components/student/StudentLayout";
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentOnboarding from "./pages/student/StudentOnboarding";
import StudentStages from "./pages/student/StudentStages";
import StudentSubjects from "./pages/student/StudentSubjects";
import StudentLessons from "./pages/student/StudentLessons";
import MySubjects from "./pages/student/MySubjects";
import StudentTeachers from "./pages/student/StudentTeachers";
import TeacherCourses from "./pages/student/TeacherCourses";
import StudentProfile from "./pages/student/StudentProfile";
import Messages from "./pages/student/Messages";
import LessonPlayer from "./pages/student/LessonPlayer";
import QuizPlayer from "./pages/student/QuizPlayer";
import MyCertificates from "./pages/student/MyCertificates";
import StudentMarketplace from "./pages/student/StudentMarketplace";
import StudentCheckout from "./pages/student/StudentCheckout";
import CoursePreview from "./pages/student/CoursePreview";
import LessonSummaryPrint from "./pages/student/LessonSummaryPrint";
import LessonSlides from "./pages/student/LessonSlides";

import AdminLayout from "./components/admin/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import TeachersManagement from "./pages/admin/TeachersManagement";
import StudentsManagement from "./pages/admin/StudentsManagement";
import StagesManagement from "./pages/admin/TaxonomyManagement"; // Reusing as StagesManagement
import SubjectsManagement from "./pages/admin/SubjectsManagement";
import LessonsManagement from "./pages/admin/LessonsManagement";
import HomepageManagement from "./pages/admin/HomepageManagement";
import TemplatesManagement from "./pages/admin/TemplatesManagement";
import AdminSettings from "./pages/admin/AdminSettings";
import PlansManagement from "./pages/admin/PlansManagement";
import SubscriptionsManagement from "./pages/admin/SubscriptionsManagement";
import InvitesManagement from "./pages/admin/InvitesManagement";
import OrganizationsManagement from "./pages/admin/OrganizationsManagement";
import CouponsManagement from "./pages/admin/CouponsManagement";
import OrdersManagement from "./pages/admin/OrdersManagement";
import TeacherApplications from "./pages/admin/TeacherApplications";

import TeacherLayout from "./components/teacher/TeacherLayout";
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherSubjects from "./pages/teacher/TeacherSubjects";
import TeacherLessons from "./pages/teacher/TeacherLessons";
import LessonWizard from "./pages/teacher/LessonWizard";
import TeacherQuizzes from "./pages/teacher/TeacherQuizzes";
import LessonEditor from "./components/admin/lessons/LessonEditor";
import TeacherProfile from "./pages/teacher/TeacherProfile";
import TeacherStart from "./pages/teacher/TeacherStart";
import StudentStart from "./pages/student/StudentStart";
import TeacherAnnouncements from "./pages/teacher/TeacherAnnouncements";
import TeacherCertificates from "./pages/teacher/TeacherCertificates";
import TeacherReviews from "./pages/teacher/TeacherReviews";
import TeacherOrders from "./pages/teacher/TeacherOrders";

import { TemplateProvider } from "./contexts/TemplateContext";

const App = () => (
  <PersistQueryClientProvider
    client={queryClient}
    persistOptions={{
      persister: queryPersister,
      maxAge: PERSIST_MAX_AGE,
      buster: CACHE_BUSTER,
    }}
  >
    <BrowserRouter>
      <AuthProvider>
        <SettingsProvider>
          <LanguageProvider>
            <CartProvider>
            <TemplateProvider>
              <TooltipProvider>
                <Toaster />
                <Sonner />
                <OfflineBanner />
                <RouteSeo />
                <Routes>
                  {/* Public routes */}
                  {/* Production landing: the arcade green+white design,
                      promoted from the /landing/10 preview variant. */}
                  <Route path="/" element={<Landing />} />
                  {/* Previous landing, kept reachable rather than orphaned. */}
                  <Route path="/landing-previous" element={<LandingPreview />} />
                  {/* Landing design variants for preview/selection */}
                  <Route path="/landing" element={<LandingIndex />} />
                  <Route path="/landing/1" element={<LandingV1 />} />
                  <Route path="/landing/2" element={<LandingV2 />} />
                  <Route path="/landing/3" element={<LandingV3 />} />
                  <Route path="/landing/4" element={<LandingV4 />} />
                  <Route path="/landing/5" element={<LandingV5 />} />
                  <Route path="/landing/6" element={<LandingV6 />} />
                  <Route path="/landing/7" element={<LandingV7 />} />
                  <Route path="/landing/8" element={<LandingV8 />} />
                  <Route path="/landing/9" element={<LandingV9 />} />
                  <Route path="/landing/10" element={<LandingV10 />} />
                  <Route path="/old" element={<Index />} />
                  <Route path="/stages" element={<Stages />} />
                  <Route path="/stages/:stageId" element={<StageDetail />} />
                  <Route path="/stages/:stageId/:subjectId" element={<SubjectDetail />} />
                  <Route path="/subjects" element={<Subjects />} />
                  <Route path="/lesson/:lessonId" element={<LessonPage />} />
                  <Route path="/plans" element={<Plans />} />
                  <Route path="/download" element={<Download />} />
                  {/* Saved lessons. Deliberately not behind ProtectedRoute: a session
                      cannot refresh offline, and these pages read only this device. */}
                  <Route path="/offline" element={<OfflineLessons />} />
                  <Route path="/offline/lesson/:id" element={<OfflineLessonReader />} />
                  <Route path="/guide" element={<Guide />} />
                  <Route path="/account" element={<Account />} />
                  <Route path="/t/:id" element={<TeacherProfilePublic />} />
                  <Route path="/teachers" element={<Instructors />} />
                  <Route path="/verify/:code" element={<VerifyCertificate />} />
                  <Route path="/terms" element={<TermsPage />} />
                  <Route path="/privacy" element={<PrivacyPage />} />
                  <Route path="/refund-policy" element={<RefundPolicyPage />} />
                  <Route path="/certificate-policy" element={<CertificatePolicyPage />} />
                  <Route path="/apply/teacher" element={<TeacherApplication />} />
                  <Route path="/marketplace" element={<PublicMarketplace />} />
                  <Route path="/course/:subjectId" element={<PublicCoursePreview />} />

                  {/* Auth routes */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/invite/:token" element={<AcceptInvite />} />
                  <Route path="/access-denied" element={<AccessDenied />} />
                  {/* Session handoff from the mobile app's admin WebView */}
                  <Route path="/auth/bridge" element={<AuthBridge />} />

                  {/* Student Onboarding (outside protected layout so it can redirect) */}
                  <Route path="/student/onboarding" element={
                    <StudentRoute allowOnboarding>
                      <StudentOnboarding />
                    </StudentRoute>
                  } />

                  {/* Admin routes (Super Admin only) */}
                  <Route path="/admin" element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }>
                    <Route index element={<AdminDashboard />} />
                    <Route path="teachers" element={<TeachersManagement />} />
                    <Route path="students" element={<StudentsManagement />} />
                    <Route path="stages" element={<StagesManagement />} />
                    <Route path="stages/:stageId/subjects" element={<SubjectsManagement />} />
                    <Route path="subjects" element={<SubjectsManagement />} />
                    <Route path="subjects/:subjectId/lessons" element={<LessonsManagement />} />
                    <Route path="lessons" element={<LessonsManagement />} />
                    <Route path="lessons/:id" element={<ErrorBoundary><LessonEditor /></ErrorBoundary>} />
                    <Route path="homepage" element={<HomepageManagement />} />
                    <Route path="templates" element={<TemplatesManagement />} />
                    <Route path="settings" element={<AdminSettings />} />
                    <Route path="plans" element={<PlansManagement />} />
                    <Route path="subscriptions" element={<SubscriptionsManagement />} />
                    <Route path="invites" element={<InvitesManagement />} />
                    <Route path="organizations" element={<OrganizationsManagement />} />
                    <Route path="coupons" element={<CouponsManagement />} />
                    <Route path="applications" element={<TeacherApplications />} />
                    <Route path="orders" element={<OrdersManagement />} />
                  </Route>

                  {/* Teacher routes (accessible by teacher and super_admin) */}
                  <Route path="/teacher" element={
                    <TeacherRoute>
                      <TeacherLayout />
                    </TeacherRoute>
                  }>
                    <Route index element={<TeacherDashboard />} />
                    <Route path="orders" element={<TeacherOrders />} />
                    <Route path="subjects" element={<TeacherSubjects />} />
                    <Route path="lessons" element={<TeacherLessons />} />
                    {/* Declared before lessons/:id so "new" is never read as an id.
                        React Router ranks static above dynamic anyway; this is explicit. */}
                    <Route path="lessons/new" element={<ErrorBoundary><LessonWizard /></ErrorBoundary>} />
                    <Route path="lessons/:id" element={<ErrorBoundary><LessonEditor /></ErrorBoundary>} />
                    <Route path="quizzes" element={<TeacherQuizzes />} />
                    <Route path="messages" element={<Messages />} />
                    <Route path="announcements" element={<TeacherAnnouncements />} />
                    <Route path="reviews" element={<TeacherReviews />} />
                    <Route path="certificates" element={<TeacherCertificates />} />
                    <Route path="profile" element={<TeacherProfile />} />
                    <Route path="start" element={<TeacherStart />} />
                  </Route>

                  {/* AI summary ("الملخص الذكي") — print and slide views.
                      Top-level ON PURPOSE: nesting them under the /student
                      layout route would wrap them in StudentLayout, whose
                      sidebar and bottom nav would end up on the printed page.
                      React Router ranks these above /student/lesson/:id
                      because the final segment is static.

                      Guarded by ProtectedRoute, not StudentRoute: teachers and
                      super_admins need these to preview a draft before
                      approving it. RLS still decides what each role receives —
                      a student gets an approved row only. */}
                  <Route path="/student/lesson/:id/summary" element={
                    <ProtectedRoute allowedRoles={['student', 'teacher', 'super_admin']}>
                      <LessonSummaryPrint />
                    </ProtectedRoute>
                  } />
                  <Route path="/student/lesson/:id/slides" element={
                    <ProtectedRoute allowedRoles={['student', 'teacher', 'super_admin']}>
                      <LessonSlides />
                    </ProtectedRoute>
                  } />

                  {/* Student Routes */}
                  <Route path="/student" element={
                    <StudentRoute>
                      <StudentLayout />
                    </StudentRoute>
                  }>
                    <Route index element={<StudentDashboard />} />
                    <Route path="marketplace" element={<StudentMarketplace />} />
                    <Route path="course/:subjectId" element={<CoursePreview />} />
                    <Route path="checkout" element={<StudentCheckout />} />
                    <Route path="stages" element={<StudentStages />} />
                    <Route path="stages/:stageId" element={<StudentSubjects />} />
                    <Route path="subjects" element={<MySubjects />} />
                    <Route path="subjects/:subjectId" element={<StudentLessons />} />
                    <Route path="teachers" element={<StudentTeachers />} />
                    <Route path="teachers/:teacherId/courses" element={<TeacherCourses />} />
                    <Route path="certificates" element={<MyCertificates />} />
                    <Route path="messages" element={<Messages />} />
                    <Route path="profile" element={<StudentProfile />} />
                    <Route path="start" element={<StudentStart />} />
                    <Route path="lesson/:id" element={<LessonPlayer />} />
                    <Route path="quiz/:quizId" element={<QuizPlayer />} />
                  </Route>

                  {/* Catch-all */}
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </TooltipProvider>
            </TemplateProvider>
            </CartProvider>
          </LanguageProvider>
        </SettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  </PersistQueryClientProvider>
);

export default App;
