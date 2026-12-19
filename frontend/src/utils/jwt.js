// ============================================================
//  JWT helper — READS (does not verify) the payload of a JWT.
//
//  A JWT is three base64url parts joined by dots: header.payload.signature.
//  The payload is plain JSON anyone can read — it's signed, not encrypted.
//  Only the SERVER can verify the signature (it has the secret key), so the
//  frontend must never TRUST these values for security decisions. Reading the
//  user's id to send back to /refresh-token is fine: the server checks it.
// ============================================================

// The backend puts the user's GUID in ClaimTypes.NameIdentifier. Depending on
// how .NET writes the token, that claim's key is either the short "nameid" or
// this long URI — so we check both.
const NAME_ID_CLAIMS = [
  "nameid",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier",
  "sub",
];

/** @returns {object | null} the decoded payload, or null if it isn't a JWT */
export function decodeJwtPayload(token) {
  try {
    const payload = token.split(".")[1];
    // base64url -> base64: swap the two URL-safe characters back.
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    // atob() decodes base64 to a "binary string"; TextDecoder turns those
    // bytes into proper UTF-8 text (so names with non-English letters work).
    const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

// ClaimTypes.Role is written as this long URI (or the short "role").
const ROLE_CLAIMS = ["http://schemas.microsoft.com/ws/2008/06/identity/claims/role", "role"];

/**
 * @returns {string | null} the role from an access token: "admin" or "user".
 * UX ONLY — decides which page to show. The SERVER enforces the real rule
 * ([Authorize(Roles = "admin")] checks the signature; a faked role gets 403).
 */
export function getRoleFromToken(token) {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  const key = ROLE_CLAIMS.find((claim) => payload[claim]);
  if (!key) return null;
  const role = payload[key];
  // A user with several roles gets an ARRAY here; take admin if it's in there.
  if (Array.isArray(role)) return role.includes("admin") ? "admin" : role[0] ?? null;
  return role;
}

/** @returns {string | null} the user's id (GUID) from an access token */
export function getUserIdFromToken(token) {
  const payload = decodeJwtPayload(token);
  if (!payload) return null;
  const key = NAME_ID_CLAIMS.find((claim) => payload[claim]);
  return key ? payload[key] : null;
}
