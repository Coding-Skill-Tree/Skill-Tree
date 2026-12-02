import Profile from "./page/member/profile/ProfilePage.jsx";
import SkillMap from "./page/skill-map/SkillMapPage.jsx";
import DemoPage from "./page/demo/DemoPage.jsx";
import Quizs from "./page/quiz/QuizResultPage.jsx";
import Dashboard from "./page/dashboard/Dashboard.jsx";
import AdminApp from "./page/admin/AdminApp.jsx";
import Home from "./page/home/Home.jsx";
import CharacterCreatePage from "./page/member/onboarding/CharacterCreatePage.jsx";
import ForgotPasswordPage from "./page/member/forget_pwd/ForgotPasswordPage.jsx";
import ResetPasswordPage from "./page/member/reset_pwd/ResetPasswordPage.jsx";
import MemberLoginPage from "./page/member/login/LoginPage.jsx";
import MemberRegisterPage from "./page/member/register/RegisterPage.jsx";
import AcceptanceLab from "./page/acceptance/AcceptanceLab.jsx";
import DevWorkbench from "./page/dev-workbench/DevWorkbench.jsx";
import { Routes, Route, useLocation } from "react-router";

function App() {
  // const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const { pathname } = useLocation();
  const isAcceptancePage = import.meta.env.DEV
    && (pathname.startsWith("/acceptance") || pathname === "/workbench");
  const isAccountFlow = [
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/onboarding",
  ].includes(pathname);

  return (
    <div>
      {!isAcceptancePage && !isAccountFlow && <Home demo={pathname === "/demo"} />}
      <Routes>
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<MemberLoginPage />} />
        <Route path="/register" element={<MemberRegisterPage />} />
        <Route path="/onboarding" element={<CharacterCreatePage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/skillmap" element={<SkillMap />} />
        <Route path="/demo" element={<DemoPage />} />
        <Route path="/quizs" element={<Quizs />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/admin/*" element={<AdminApp />} />
        {import.meta.env.DEV && <Route path="/acceptance" element={<AcceptanceLab />} />}
        {import.meta.env.DEV && <Route path="/workbench" element={<DevWorkbench />} />}
      </Routes>
    </div>
  );
}

export default App;

// =============================================
/* {path === "/admin" || path.startsWith("/admin/") ? (
        <AdminApp />
      ) : (
        <div className="app-container">
          <Dashboard />
        </div>
      )} */
