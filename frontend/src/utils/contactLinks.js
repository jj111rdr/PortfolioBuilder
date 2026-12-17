// ============================================================
//  CONTACT LINKS — turns the AI-extracted `contact` object of a
//  generated portfolio into safe links for <SocialLinks>.
//
//  SECURITY: these values come from a user-uploaded CV, so treat them
//  as untrusted. A CV could contain "javascript:alert(1)" — putting that
//  in an href would run code when clicked (XSS). So web links must be
//  http/https, and mailto:/tel:/WhatsApp links are BUILT here from
//  cleaned-up values, never copied as-is.
// ============================================================

/**
 * Makes a safe http(s) URL, or returns null.
 * "linkedin.com/in/x" (no scheme, common in CVs) becomes "https://linkedin.com/in/x".
 */
export function toSafeWebUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  // Already has a scheme ("https:", "mailto:", "javascript:"…)? Keep it to check below.
  // Otherwise assume it's a bare web address and add https://.
  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;

  try {
    const url = new URL(candidate); // throws if it isn't a valid URL
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

export function toEmailHref(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().replace(/^mailto:/i, "");
  // Deliberately simple check: something@something.something, no spaces.
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? `mailto:${email}` : null;
}

// Keeps only digits (and a leading +). "+92 333 4155202" -> "+923334155202"
function phoneDigits(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  return trimmed.startsWith("+") ? `+${digits}` : digits;
}

function toPhoneHref(value) {
  const digits = phoneDigits(value);
  return digits.replace("+", "").length >= 7 ? `tel:${digits}` : null;
}

export function toWhatsAppHref(value) {
  // wa.me wants the international number with no "+" or spaces.
  const digits = phoneDigits(value).replace("+", "");
  return digits.length >= 7 ? `https://wa.me/${digits}` : null;
}

// Display order of the icons, and how each field becomes a link.
const FIELDS = [
  { key: "linkedin", toHref: toSafeWebUrl },
  { key: "github", toHref: toSafeWebUrl },
  { key: "website", toHref: toSafeWebUrl },
  { key: "facebook", toHref: toSafeWebUrl },
  { key: "instagram", toHref: toSafeWebUrl },
  { key: "twitter", toHref: toSafeWebUrl },
  { key: "whatsapp", toHref: toWhatsAppHref },
  { key: "email", toHref: toEmailHref },
  { key: "phone", toHref: toPhoneHref },
];

/**
 * @param {object | undefined} contact  e.g. { email: "...", linkedin: "...", ... }
 * @returns {{ key: string, href: string }[]}  only the fields that produced a valid link
 */
export function buildContactLinks(contact) {
  if (!contact || typeof contact !== "object") return [];

  // Most people's CV number is also their WhatsApp, so if the CV didn't name a
  // WhatsApp number we use the phone number. (If it isn't on WhatsApp, the
  // WhatsApp app itself tells the visitor so — nothing breaks.)
  const filled = { ...contact, whatsapp: contact.whatsapp || contact.phone };

  // Don't show a separate phone icon for the very same number as WhatsApp.
  if (phoneDigits(filled.phone).replace("+", "") === phoneDigits(filled.whatsapp).replace("+", "")) {
    filled.phone = "";
  }

  return FIELDS.map(({ key, toHref }) => ({ key, href: toHref(filled[key]) })).filter(
    (link) => link.href !== null,
  );
}
