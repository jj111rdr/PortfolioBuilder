// ============================================================
//  IMAGE URLS — turns a stored image path into something <img src> can load.
//
//  The backend saves uploads under its own wwwroot and returns a
//  ROOT-RELATIVE path, e.g. "/ImageUploads/ali/3f2c….webp". In dev the Vite
//  proxy forwards /ImageUploads to the backend, so the path works as-is on
//  our own origin (API_BASE is "" in dev; production may set a base).
//
//  Security: the path lives in the portfolio JSON, which the user can PUT
//  with any value. So we only accept the exact shape the upload endpoint
//  produces. Anything else (e.g. "//evil.com/x.png", a protocol-relative URL
//  to another site, or "../" tricks) is ignored and no image is shown.
// ============================================================
import { API_BASE } from "../api/apiClient";

const SAFE_IMAGE_PATH = /^\/[A-Za-z0-9_-]+(\/[A-Za-z0-9_.-]+)+\.(jpe?g|png|webp)$/i;

/** "/ImageUploads/u/x.png" -> API_BASE + that path (dev: unchanged), else null. */
export function toImageSrc(path) {
  if (typeof path !== "string") return null;
  if (!SAFE_IMAGE_PATH.test(path) || path.includes("..")) return null;
  return `${API_BASE}${path}`;
}

/** Every image path a portfolio's content uses (photo + job + project images). */
export function collectImagePaths(content) {
  const paths = new Set();
  if (!content) return paths;
  if (typeof content.photo === "string" && content.photo) paths.add(content.photo);
  for (const list of [content.experience, content.projects]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (typeof item?.image === "string" && item.image) paths.add(item.image);
    }
  }
  return paths;
}
