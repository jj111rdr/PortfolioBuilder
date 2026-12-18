// "/PortfolioBuilder/:username" — the PUBLIC, static page a user shares.
// Deliberately NO site navigation: the page belongs to the portfolio owner,
// not to the JJ website. Only a small floating light/dark toggle remains.
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import PortfolioView from "../components/portfolio/PortfolioView";
import ThemeToggle from "../components/common/ThemeToggle";
import { getPortfolio } from "../api/portfolioApi";
import "./PublicPortfolioPage.css";

export default function PublicPortfolioPage() {
  const { username } = useParams();
  const [portfolio, setPortfolio] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadPortfolio() {
      try {
        const result = await getPortfolio(username);
        if (!cancelled) setPortfolio(result);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPortfolio();
    return () => {
      cancelled = true;
    };
  }, [username]);

  return (
    <div className="public-page">
      <ThemeToggle className="public-page__theme-toggle" />

      {loading && <p className="public-page__message">Loading portfolio…</p>}
      {error && <p className="public-page__message" role="alert">{error}</p>}
      {!loading && !error && !portfolio?.content && (
        <p className="public-page__message">
          There's no portfolio at this address yet.
        </p>
      )}
      {!loading && !error && portfolio?.content && <PortfolioView portfolio={portfolio} />}
    </div>
  );
}
