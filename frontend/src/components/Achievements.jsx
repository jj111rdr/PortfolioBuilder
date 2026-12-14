// Certifications, achievements, and leadership as a grid of cards.
import { achievements } from "../data/achievements";
import Section from "./common/Section";
import "./Achievements.css";

export default function Achievements() {
  return (
    <Section id="achievements" index="06" title="Certifications & Achievements" altBg>
      <div className="achievements">
        {achievements.map((item, i) => (
          <article key={i} className="achievement-card">
            <span className="achievement-card__icon">{item.icon}</span>
            <div>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}
