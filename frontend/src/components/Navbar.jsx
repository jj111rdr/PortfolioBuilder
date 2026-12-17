// Fixed top navigation. Links jump to section ids via smooth scroll.
// `NAV_ITEMS` drives both the links and their order.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { profile } from "../data/profile";
import ThemeToggle from "./common/ThemeToggle";
import "./Navbar.css";

const NAV_ITEMS = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "contact", label: "Contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  // Add a background once the user scrolls past the hero.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Initials for the logo mark.
  const initials = profile.name
    .split(" ")
    .map((w) => w[0])
    .join("");

  return (
    <header className={`navbar ${scrolled ? "navbar--scrolled" : ""}`}>
      <nav className="navbar__inner">
        <a href="#top" className="navbar__logo">
          {initials}<span className="accent">.</span>
        </a>
        <div className="navbar__right">
          <ul className="navbar__links">
            {NAV_ITEMS.map((item, i) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>
                  <span className="navbar__num">0{i + 1}.</span> {item.label}
                </a>
              </li>
            ))}
          </ul>
          {/* <Link> (not <a>) switches to another page without a full reload. */}
          <Link to="/login" className="navbar__cta">
            Build your own portfolio
          </Link>
          <ThemeToggle />
        </div>
      </nav>
    </header>
  );
}
