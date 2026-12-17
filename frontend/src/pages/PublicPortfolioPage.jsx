import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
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
      <header className="public-page__bar">
        <Link to="/">Portfolio Builder</Link>
        <div className="public-page__bar-right">
          <Link to="/login" className="public-page__cta">
            Build your own portfolio
          </Link>
          <ThemeToggle />
        </div>
      </header>

      {loading && <p className="public-page__message">Loading portfolio…</p>}
      {error && <p className="public-page__message" role="alert">{error}</p>}
      {!loading && !error && <PortfolioView portfolio={portfolio} />}
    </div>
  );
}
