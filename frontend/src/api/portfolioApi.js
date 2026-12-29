// ============================================================
//  PORTFOLIO API — the ONLY place the frontend talks to /api/Portfolio.
//  Protected calls go through authFetch (adds the token, handles refresh).
//  All functions throw ApiError (or SessionExpiredError) on failure.
// ============================================================
import { API_BASE, ApiError, authFetch, readError, safeFetch } from "./apiClient";

export { ApiError, SessionExpiredError } from "./apiClient";

/**
 * POST /api/Portfolio/GenerateFromCv  [Authorize]
 * Uploads a CV PDF; the backend's AI builds (or REPLACES) the user's portfolio.
 * @returns {Promise<object>} the saved portfolio (PortfolioResponseDto)
 */
export async function generatePortfolioFromCv(file) {
  // FormData = a multipart/form-data body, the format for file uploads.
  // Don't set Content-Type yourself — the browser adds it with the boundary.
  const formData = new FormData();
  formData.append("file", file);

  const response = await authFetch("/api/Portfolio/GenerateFromCv", {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not generate the portfolio."),
      response.status,
    );
  }
  return response.json();
}

/**
 * POST /api/Portfolio/UploadImage  [Authorize]
 * Uploads ONE image (jpg/png/webp, max 3 MB). It is NOT attached to the
 * portfolio yet — the caller puts the returned path into the edit-form state,
 * and the normal "Save changes" (PUT EditPortfolio) stores it.
 * @returns {Promise<string>} root-relative path, e.g. "/ImageUploads/ali/<guid>.webp"
 */
export async function uploadImage(file) {
  const formData = new FormData();
  formData.append("file", file); // field name must match the C# parameter: IFormFile file

  const response = await authFetch("/api/Portfolio/UploadImage", {
    method: "POST",
    body: formData, // again: no Content-Type header for FormData
  });

  if (response.status === 413) {
    throw new ApiError("That image is too large. The limit is 3 MB.", 413);
  }
  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not upload the image."),
      response.status,
    );
  }

  // ASP.NET's Ok("…") sends a string as plain text, but accept a JSON
  // string ("\"/ImageUploads/…\"") too, in case the formatter changes.
  const body = (await response.text()).trim();
  return body.startsWith('"') ? JSON.parse(body) : body;
}

/**
 * DELETE /api/Portfolio/DeleteImage?imageUrl=…  [Authorize]
 * Deletes one of the logged-in user's OWN uploaded files (the server only
 * looks in the caller's folder). Idempotent: an already-missing file is fine.
 * Best-effort cleanup — never throws, so it can't break a save.
 */
export async function deleteImage(imageUrl) {
  try {
    await authFetch(`/api/Portfolio/DeleteImage?imageUrl=${encodeURIComponent(imageUrl)}`, {
      method: "DELETE",
    });
  } catch {
    // ignore: worst case an unused file stays on the server
  }
}

/**
 * GET /api/Portfolio/{username}  [AllowAnonymous] — the public portfolio.
 * @returns {Promise<object | null>} the portfolio, or null if this user has none yet (404)
 */
export async function getPortfolio(username) {
  const response = await safeFetch(
    `${API_BASE}/api/Portfolio/${encodeURIComponent(username)}`,
  );

  if (response.status === 404) return null;

  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not load the portfolio."),
      response.status,
    );
  }
  return response.json();
}

/**
 * PUT /api/Portfolio/EditPortfolio  [Authorize]
 * Saves the logged-in user's edits. The backend takes the username from the
 * token, so a user can only ever save their OWN portfolio.
 * @param {{ headline: string, content: object }} changes  — matches UpdatePortfolioDto
 * @returns {Promise<object>} the saved portfolio
 */
export async function updatePortfolio(changes) {
  const response = await authFetch("/api/Portfolio/EditPortfolio", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  });

  if (!response.ok) {
    throw new ApiError(
      await readError(response, "Could not save your changes."),
      response.status,
    );
  }
  return response.json();
}
