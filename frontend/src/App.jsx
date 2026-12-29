// Root component: maps each URL to a page.
// <Routes> looks at the current URL and renders the matching <Route>'s element —
// like a switch statement on the address bar. No page reload happens when you
// move between them; React just swaps which page component is shown.
import { Routes, Route } from "react-router";
import RequireAuth from "./auth/RequireAuth";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ConfirmEmailPage from "./pages/ConfirmEmailPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import BuildPortfolioPage from "./pages/BuildPortfolioPage";
import PublicPortfolioPage from "./pages/PublicPortfolioPage";
import EditPortfolioPage from "./pages/EditPortfolioPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />

      {/* Public account pages (the emails link to the last three) */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/confirm-email" element={<ConfirmEmailPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Logged-in only — RequireAuth sends everyone else to /login */}
      <Route path="/build" element={<RequireAuth><BuildPortfolioPage /></RequireAuth>} />
      <Route path="/build/edit" element={<RequireAuth><EditPortfolioPage /></RequireAuth>} />

      {/* Admin only (non-admins go to /build; the API also rejects them with 403) */}
      <Route path="/admin" element={<RequireAuth adminOnly><AdminPage /></RequireAuth>} />

      {/* PUBLIC + read-only: the link users share with anyone */}
      <Route path="/PortfolioBuilder/:username" element={<PublicPortfolioPage />} />
    </Routes>
  );
}
