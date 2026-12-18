// The "upload your CV" form. Validates the file in the browser (quick
// feedback), uploads it, and hands the generated portfolio to the parent
// via onGenerated(portfolio). The parent decides what to show next.
import { useState } from "react";
import { generatePortfolioFromCv } from "../../api/portfolioApi";
import "./CvUploadForm.css";

const MAX_CV_SIZE = 10 * 1024 * 1024; // 10 MB — same cap as the backend

export default function CvUploadForm({ onGenerated, onSessionExpired, submitLabel }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!file) {
      setError("Choose a PDF CV to upload.");
      return;
    }
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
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
      const generated = await generatePortfolioFromCv(file);
      onGenerated(generated);
    } catch (err) {
      if (err.name === "SessionExpiredError") {
        onSessionExpired();
        return;
      }
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form className="cv-upload" onSubmit={handleSubmit}>
        {error && <p className="cv-upload__alert" role="alert">{error}</p>}

        <label htmlFor="cv-file">CV PDF</label>
        <input
          id="cv-file"
          type="file"
          accept=".pdf,application/pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
        <p className="cv-upload__hint">PDF only · maximum 10 MB</p>

        <button type="submit" disabled={submitting}>
          {submitting ? "Building your portfolio… (this can take a few seconds)" : submitLabel}
        </button>
      </form>

      <p className="cv-upload__privacy">
        Your CV is processed by a third-party AI service to generate your portfolio.
      </p>
    </>
  );
}
