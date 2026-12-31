// "About me" — renders the paragraphs from profile.about.
import { profile } from "../data/profile";
import Section from "./common/Section";
import "./About.css";

export default function About() {
  return (
    <Section id="about" index="01" title="About Me" className="about-section">
      <div className="about">
        <div className="about__text">
          {profile.about.map((para, i) => (
            <p key={i}>{para}</p>
          ))}
        </div>
      </div>
    </Section>
  );
}
