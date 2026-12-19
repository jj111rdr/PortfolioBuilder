// Root component: maps each URL to a page.
// <Routes> looks at the current URL and renders the matching <Route>'s element —
// like a switch statement on the address bar. No page reload happens when you
// move between them; React just swaps which page component is shown.
import { Routes, Route } from "react-router";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import BuildPortfolioPage from "./pages/BuildPortfolioPage";
import PublicPortfolioPage from "./pages/PublicPortfolioPage";
import EditPortfolioPage from "./pages/EditPortfolioPage";
import AdminPage from "./pages/AdminPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      {/* Logged-in only (each page redirects to /login otherwise) */}
      <Route path="/build" element={<BuildPortfolioPage />} />
      <Route path="/build/edit" element={<EditPortfolioPage />} />
      {/* Admin only (redirects non-admins; the API also rejects them with 403) */}
      <Route path="/admin" element={<AdminPage />} />
      {/* PUBLIC + read-only: the link users share with anyone */}
      <Route path="/PortfolioBuilder/:username" element={<PublicPortfolioPage />} />
    </Routes>
  );
}
