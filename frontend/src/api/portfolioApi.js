const API_BASE = import.meta.env.VITE_API_BASE_URL;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function readError(response, fallback) {
  const text = await response.text();
  if (!text) return fallback;

  try {
    const problem = JSON.parse(text);
    return problem.detail || problem.title || fallback;
  } catch {
    return text;
  }
}

export async function generatePortfolioFromCv(file, accessToken) {
  const formData = new FormData();
  formData.append("file", file);

  let response;
  try {
    response = await fetch(`${API_BASE}/api/Portfolio/GenerateFromCv`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      body: formData,
    });
  } catch {
    throw new ApiError("Network error. Please try again later.", 0);
  }

  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not generate the portfolio."),
      response.status,
    );
  }

  return response.json();
}

export async function getPortfolio(username) {
  let response;
  try {
    response = await fetch(
      `${API_BASE}/api/Portfolio/${encodeURIComponent(username)}`,
    );
  } catch {
    throw new ApiError("Network error. Please try again later.", 0);
  }

  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not load this portfolio."),
      response.status,
    );
  }

  return response.json();
}
