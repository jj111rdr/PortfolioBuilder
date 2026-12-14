// The first thing visitors see: greeting, name, tagline, a one-line pitch,
// call-to-action buttons, and social links.
import { profile } from "../data/profile";
import SocialLinks from "./common/SocialLinks";
import "./Hero.css";
import profilePhoto from "../assets/profile.jpeg";

export default function Hero() {
  return (
    <section id="top" className="hero">
      <div className="hero__inner">
        <div className="hero__header">
          {profile.hasPhoto && (
            <img
              src={profilePhoto}
              alt={`Photo of ${profile.name}`}
              className="hero__photo"
            />
          )}
          <div className="hero__text">
            <p className="hero__greeting">Hi, my name is</p>

            <h1 className="hero__name">{profile.name}.</h1>
            <h2 className="hero__tagline">
              {profile.tagline} | {profile.roles.join("  /  ")}
            </h2>
          </div>
        </div>

        <p className="hero__pitch">{profile.intro}</p>

        <div className="hero__meta">
          <span className="hero__location">📍 {profile.location}</span>
        </div>

        <div className="hero__cta">
          <a href="#projects" className="btn btn--primary">View my work</a>
          <a href="#contact" className="btn btn--ghost">Get in touch</a>
        </div>

        <SocialLinks className="hero__socials" />
      </div>
    </section>
  );
}
