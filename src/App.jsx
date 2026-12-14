import { Route, Routes, useLocation, Navigate } from "react-router";
import Profile from "./page/member/profile/ProfilePage.jsx";
import SkillMap from "./page/skill-map/SkillMapPage.jsx";
import LearningMaterialsPage from "./page/learning-materials/LearningMaterialsPage.jsx";
import QuizTutorialPage from "./page/quiz/QuizTutorialPage.jsx";
import QuizPage from "./page/quiz/QuizPage.jsx";
import QuizResultPage from "./page/quiz/QuizResultPage.jsx";
import Dashboard from "./page/dashboard/Dashboard.jsx";
import AdminApp from "./page/admin/AdminApp.jsx";
import Home from "./page/home/Home.jsx";
import RequireMember from "./page/shared-components/RequireMember.jsx";
import CharacterCreatePage from "./page/member/onboarding/CharacterCreatePage.jsx";
import MemberLoginPage from "./page/member/login/LoginPage.jsx";
import MemberRegisterPage from "./page/member/register/RegisterPage.jsx";
import ForgotPasswordPage from "./page/member/forget_pwd/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./page/member/reset_pwd/ResetPasswordPage.jsx";
import AcceptanceLab from "./page/acceptance/AcceptanceLab.jsx";
import DevWorkbench from "./page/dev-workbench/DevWorkbench.jsx";
import WelcomePage from "./page/member/introduce/WelcomePage.jsx";

function App() {
  const { pathname } = useLocation();
  const isDeveloperPage =
    import.meta.env.DEV &&
    (pathname.startsWith("/acceptance") || pathname === "/workbench");
  const isAccountPage = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/onboarding",
  ].includes(pathname);
  const isIntroPage = pathname.replace(/\/+$/, "") === "/skilltree";

  return (
    <div>
      {!isDeveloperPage && !isAccountPage && !isIntroPage && (
        <Home demo={pathname === "/demo"} />
      )}
      <Routes>
        <Route path="/skilltree" element={<WelcomePage />} />
        <Route
          path="/profile"
          element={
            <RequireMember>
              <Profile />
            </RequireMember>
          }
        />
        <Route path="/login" element={<MemberLoginPage />} />
        <Route path="/register" element={<MemberRegisterPage />} />
        <Route path="/onboarding" element={<CharacterCreatePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/skillmap"
          element={
            <RequireMember>
              <SkillMap />
            </RequireMember>
          }
        />
        <Route path="/demo" element={<Navigate to="/skillmap" replace />} />
        <Route
          path="/materials/:categoryId"
          element={
            <RequireMember>
              <LearningMaterialsPage />
            </RequireMember>
          }
        />
        <Route
          path="/learn/:skillId"
          element={
            <RequireMember>
              <QuizTutorialPage />
            </RequireMember>
          }
        />
        <Route
          path="/quiz/attempts/:attemptId"
          element={
            <RequireMember>
              <QuizPage />
            </RequireMember>
          }
        />
        <Route
          path="/quiz/attempts/:attemptId/result"
          element={
            <RequireMember>
              <QuizResultPage />
            </RequireMember>
          }
        />
        <Route path="/quizs" element={<Navigate to="/learn/H01" replace />} />
        <Route
          path="/dashboard"
          element={
            <RequireMember>
              <Dashboard />
            </RequireMember>
          }
        />
        <Route path="/admin/*" element={<AdminApp />} />
        {import.meta.env.DEV && (
          <Route path="/acceptance" element={<AcceptanceLab />} />
        )}
        {import.meta.env.DEV && (
          <Route path="/workbench" element={<DevWorkbench />} />
        )}
      </Routes>
    </div>
  );
}

export default App;
