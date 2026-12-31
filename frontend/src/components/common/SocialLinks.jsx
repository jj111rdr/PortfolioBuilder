// Renders a row of round contact/social icons.
//
// Two ways to use it:
//   <SocialLinks />                  — Junaid's own links, from profile.socials
//                                      (any "TODO" placeholder is hidden).
//   <SocialLinks links={[...]} />    — any list of { key, href }, e.g. a generated
//                                      portfolio's links from utils/contactLinks.js.
//
// onEmailClick (optional): when given, the email icon becomes a BUTTON that
// calls onEmailClick(address) — e.g. to copy it — instead of a mailto: link.
import {
  FaLinkedinIn,
  FaGithub,
  FaFacebookF,
  FaInstagram,
  FaXTwitter,
  FaGlobe,
  FaWhatsapp,
  FaEnvelope,
  FaPhone,
} from "react-icons/fa6";
import { profile } from "../../data/profile";
import "./SocialLinks.css";

// Font Awesome icons (via react-icons). Each one is a React component
// that renders an inline <svg>, so CSS `color` and `font-size` style it.
const ICONS = {
  linkedin: FaLinkedinIn,
  github: FaGithub,
  facebook: FaFacebookF,
  instagram: FaInstagram,
  twitter: FaXTwitter,
  website: FaGlobe,
  whatsapp: FaWhatsapp,
  email: FaEnvelope,
  phone: FaPhone,
};

const LABELS = {
  linkedin: "LinkedIn",
  github: "GitHub",
  facebook: "Facebook",
  instagram: "Instagram",
  twitter: "X (Twitter)",
  website: "Website",
  whatsapp: "WhatsApp",
  email: "Email",
  phone: "Phone",
};

// Junaid's own links, in the { key, href } shape.
function ownProfileLinks() {
  return Object.entries(profile.socials)
    .filter(([, url]) => url && !url.startsWith("TODO"))
    .map(([key, url]) => ({ key, href: url }));
}

export default function SocialLinks({ links, className = "", onEmailClick }) {
  // `??` means "use the right side only if the left is null/undefined".
  const items = links ?? ownProfileLinks();
  if (items.length === 0) return null;

  return (
    <ul className={`socials ${className}`}>
      {items.map(({ key, href }) => {
        // Capitalised so JSX treats it as a component, not an HTML tag.
        const Icon = ICONS[key];
        // Web links open in a new tab; mailto:/tel: should NOT (they open an app).
        const isWebLink = href.startsWith("http");
        const label = LABELS[key] ?? key;
        const icon = Icon ? <Icon aria-hidden="true" /> : key;

        if (key === "email" && onEmailClick) {
          return (
            <li key={key}>
              <button
                type="button"
                onClick={() => onEmailClick(href.replace(/^mailto:/, ""))}
                aria-label="Copy email address"
                title="Copy email address"
              >
                {icon}
              </button>
            </li>
          );
        }

        return (
          <li key={key}>
            <a
              href={href}
              {...(isWebLink && { target: "_blank", rel: "noopener noreferrer" })}
              aria-label={label}
              title={label}
            >
              {icon}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
