// Renders the social icon row. Reads URLs from profile.socials and hides
// any link still set to a "TODO" placeholder, so nothing broken shows.
import { FaLinkedinIn, FaGithub, FaFacebookF, FaInstagram } from "react-icons/fa6";
import { profile } from "../../data/profile";
import "./SocialLinks.css";

// Font Awesome brand icons (via react-icons). Each one is a React component
// that renders an inline <svg>, so CSS `color` and `font-size` style it.
const ICONS = {
  linkedin: FaLinkedinIn,
  github: FaGithub,
  facebook: FaFacebookF,
  instagram: FaInstagram,
};

const LABELS = {
  linkedin: "LinkedIn",
  github: "GitHub",
  facebook: "Facebook",
  instagram: "Instagram",
};

export default function SocialLinks({ className = "" }) {
  const links = Object.entries(profile.socials).filter(
    ([, url]) => url && !url.startsWith("TODO")
  );

  return (
    <ul className={`socials ${className}`}>
      {links.map(([key, url]) => {
        // Capitalised so JSX treats it as a component, not an HTML tag.
        const Icon = ICONS[key];
        return (
          <li key={key}>
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={LABELS[key]}
              title={LABELS[key]}
            >
              {Icon ? <Icon aria-hidden="true" /> : key}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
