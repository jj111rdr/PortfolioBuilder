import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import PortfolioView from "../components/portfolio/PortfolioView";
import ThemeToggle from "../components/common/ThemeToggle";
import { generatePortfolioFromCv } from "../api/portfolioApi";
import {
  getAccessToken,
  getStoredUsername,
} from "../utils/authStorage";
import "./BuildPortfolioPage.css";

const MAX_CV_SIZE = 10 * 1024 * 1024;

export default function BuildPortfolioPage() {
  const navigate = useNavigate();
  const accessToken = getAccessToken();
  const username = getStoredUsername();

  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [portfolio, setPortfolio] = useState(null);

  useEffect(() => {
    if (!accessToken) {
      navigate("/login", { replace: true });
    }
  }, [accessToken, navigate]);

  if (!accessToken) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!file) {
      setError("Choose a PDF CV to upload.");
      return;
    }

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Only PDF CV files are supported.");
      return;
    }

    if (file.size > MAX_CV_SIZE) {
      setError("The CV must be 10 MB or smaller.");
      return;
    }

    setSubmitting(true);
    try {
      const generated = await generatePortfolioFromCv(file, accessToken);
      setPortfolio(generated);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="build-page">
      <header className="build-page__bar">
        <Link to="/" className="build-page__logo">
          PB<span className="accent">.</span>
        </Link>
        <div className="build-page__bar-right">
          <Link to="/" className="build-page__back">← Back to portfolio</Link>
          <ThemeToggle />
        </div>
      </header>

      <main>
        <section className="build-page__upload">
          <p className="build-page__eyebrow">Build your portfolio</p>
          <h1>Upload your CV</h1>
          <p>
            The backend extracts the text, sends it to the AI parser, and saves
            the generated portfolio JSON to your account.
          </p>

          <form className="build-page__form" onSubmit={handleSubmit}>
            {error && (
              <p className="build-page__alert" role="alert">{error}</p>
            )}

            <label htmlFor="cv-file">CV PDF</label>
            <input
              id="cv-file"
              type="file"
              accept=".pdf,application/pdf"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
            <p className="build-page__hint">PDF only · maximum 10 MB</p>

            <button type="submit" disabled={submitting}>
              {submitting ? "Building your portfolio…" : "Generate portfolio"}
            </button>
          </form>

          <p className="build-page__privacy">
            Your CV is processed by a third-party AI service to generate your
            portfolio.
          </p>
        </section>

        {portfolio && (
          <section className="build-page__result">
            <div className="build-page__result-head">
              <div>
                <p className="build-page__eyebrow">Portfolio generated</p>
                <h2>Your portfolio is ready</h2>
              </div>
              <div className="build-page__links">
                {portfolio.portfolioLink && (
                  <a
                    href={portfolio.portfolioLink}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Assigned address
                  </a>
                )}
                {portfolio.username && (
                  <Link to={`/PortfolioBuilder/${portfolio.username}`}>
                    Preview here
                  </Link>
                )}
              </div>
            </div>

            <PortfolioView portfolio={portfolio} />
          </section>
        )}

        {!portfolio && username && (
          <p className="build-page__signed-in">
            Signed in as <strong>{username}</strong>
          </p>
        )}
      </main>
    </div>
  );
}
