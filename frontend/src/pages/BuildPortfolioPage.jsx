// "/build" — the logged-in user's dashboard.
//
//   • Has a portfolio  -> shows it, with Edit / Re-upload CV / View public page /
//                         Copy share link.
//   • No portfolio yet -> shows the CV upload form.
//
// The portfolio is FETCHED on arrival, so logging in shows the user's
// existing portfolio — no need to upload the CV again.
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import AppTopBar from "../components/common/AppTopBar";
import CvUploadForm from "../components/portfolio/CvUploadForm";
import PortfolioView from "../components/portfolio/PortfolioView";
import { getPortfolio } from "../api/portfolioApi";
import { clearAuthSession, getStoredUsername, isAdmin } from "../utils/authStorage";
import "./BuildPortfolioPage.css";

// The public, read-only address a user shares with anyone (no login needed).
// Built from the CURRENT site address, so it's right in dev and in production.
function shareUrlFor(username) {
  return `${window.location.origin}/PortfolioBuilder/${encodeURIComponent(username)}`;
}

export default function BuildPortfolioPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const username = getStoredUsername();

  const [portfolio, setPortfolio] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  // A one-line success message ("Changes saved", "Link copied"…).
  // The edit page passes "saved" through navigation state after a save.
  const [notice, setNotice] = useState(location.state?.saved ? "Your changes were saved." : "");

  // Not logged in? Go to /login. (replace: true = don't leave /build in history.)
  useEffect(() => {
    if (!username) navigate("/login", { replace: true });
  }, [username, navigate]);

  // Consume the "saved" flag so a page refresh doesn't show the notice again.
  useEffect(() => {
    if (location.state?.saved) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  // Load the user's existing portfolio once, when the page opens.
  useEffect(() => {
    if (!username) return;
    let cancelled = false; // ignore the answer if the user already left the page

    getPortfolio(username)
      .then((result) => {
        if (cancelled) return;
        // A portfolio row without content counts as "none yet".
        setPortfolio(result?.content ? result : null);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [username]);

  if (!username) return null;

  function handleLogout() {
    clearAuthSession();
    navigate("/");
  }

  function handleSessionExpired() {
    navigate("/login", { state: { sessionExpired: true } });
  }

  function handleGenerated(generated) {
    setPortfolio(generated);
    setShowUpload(false);
    setNotice("Your portfolio was generated from your CV.");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleCopyLink() {
    try {
      // The Clipboard API is async and only works on https:// or localhost.
      await navigator.clipboard.writeText(shareUrlFor(username));
      setNotice("Share link copied — paste it anywhere.");
    } catch {
      setNotice("Couldn't copy automatically — select the link and copy it.");
    }
  }

  const hasPortfolio = portfolio !== null;
  const shareUrl = shareUrlFor(username);

  return (
    <div className="build-page">
      <AppTopBar>
        <span className="build-page__user">
          Signed in as <strong>{username}</strong>
        </span>
        {/* Only the admin sees this — and the API still checks on its own. */}
        {isAdmin() && (
          <Link to="/admin" className="app-top-bar__link">Users list</Link>
        )}
        <button type="button" className="app-top-bar__link" onClick={handleLogout}>
          Log out
        </button>
      </AppTopBar>

      <main className="build-page__main">
        {loading && <p className="build-page__message">Loading your portfolio…</p>}

        {!loading && loadError && (
          <p className="build-page__message build-page__message--error" role="alert">
            {loadError}
          </p>
        )}

        {/* ---- Upload: new users, or "Re-upload CV" ---- */}
        {!loading && !loadError && (!hasPortfolio || showUpload) && (
          <section className="build-page__upload">
            <p className="build-page__eyebrow">
              {hasPortfolio ? "Re-upload CV" : "Build your portfolio"}
            </p>
            <h1>{hasPortfolio ? "Upload a new CV" : "Upload your CV"}</h1>
            <p>
              {hasPortfolio
                ? "This REPLACES your current portfolio — including any edits you made and any pictures you added — with one generated from the new CV."
                : "Our AI reads your CV and builds a portfolio from it. You can edit everything afterwards."}
            </p>

            <CvUploadForm
              submitLabel={hasPortfolio ? "Replace my portfolio" : "Generate portfolio"}
              onGenerated={handleGenerated}
              onSessionExpired={handleSessionExpired}
            />

            {hasPortfolio && (
              <button
                type="button"
                className="build-page__cancel"
                onClick={() => setShowUpload(false)}
              >
                Cancel — keep my current portfolio
              </button>
            )}
          </section>
        )}

        {/* ---- Dashboard: the user's portfolio + actions ---- */}
        {!loading && hasPortfolio && !showUpload && (
          <>
            <section className="build-page__dashboard">
              <p className="build-page__eyebrow">Your portfolio</p>
              <h1>Welcome back, {portfolio.fullName || username}</h1>

              {notice && (
                <p className="build-page__notice" role="status">{notice}</p>
              )}

              <div className="build-page__actions">
                <Link to="/build/edit" className="btn btn--primary">Edit portfolio</Link>
                <button type="button" className="btn btn--ghost" onClick={() => setShowUpload(true)}>
                  Re-upload CV
                </button>
              </div>

              <div className="build-page__share">
                <p className="build-page__share-label">
                  Your public link — anyone can view it, no account needed:
                </p>
                <div className="build-page__share-row">
                  {/* readOnly input: easy to select & copy by hand, can't be edited */}
                  <input
                    type="text"
                    readOnly
                    value={shareUrl}
                    aria-label="Your public portfolio link"
                    onFocus={(e) => e.target.select()}
                  />
                  <button type="button" onClick={handleCopyLink}>Copy link</button>
                  <a href={shareUrl} target="_blank" rel="noopener noreferrer">Open ↗</a>
                </div>
              </div>
            </section>

            <section className="build-page__preview">
              <p className="build-page__preview-label">Preview — this is what visitors see</p>
              <PortfolioView portfolio={portfolio} />
            </section>
          </>
        )}
      </main>
    </div>
  );
}
