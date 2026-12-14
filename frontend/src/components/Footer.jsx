// Small footer credit line.
import { profile } from "../data/profile";
import "./Footer.css";

export default function Footer() {
  return (
    <footer className="footer">
      <p>
        Designed &amp; built by {profile.name} · {new Date().getFullYear()}
      </p>
    </footer>
  );
}
