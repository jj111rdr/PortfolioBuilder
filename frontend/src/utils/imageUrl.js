// ============================================================
//  IMAGE URLS — turns a stored image path into something <img src> can load.
//
//  The backend saves uploads under its own wwwroot and returns a
//  ROOT-RELATIVE path, e.g. "/ImageUploads/ali/3f2c….webp". Images are
//  served by the BACKEND (https://localhost:7036), not by Vite, so we
//  prepend API_BASE.
//
//  Security: the path lives in the portfolio JSON, which the user can PUT
//  with any value. So we only accept the exact shape the upload endpoint
//  produces. Anything else (e.g. "@evil.com/x.png", which would turn
//  "https://localhost:7036@evil.com/x.png" into a request to evil.com, or
//  "../" tricks) is ignored and no image is shown.
// ============================================================
import { API_BASE } from "../api/apiClient";

const SAFE_IMAGE_PATH = /^\/[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)+\.(jpe?g|png|webp)$/i;

/** "/ImageUploads/u/x.png" -> "https://localhost:7036/ImageUploads/u/x.png", else null. */
export function toImageSrc(path) {
  if (typeof path !== "string") return null;
  if (!SAFE_IMAGE_PATH.test(path) || path.includes("..")) return null;
  return `${API_BASE}${path}`;
}
