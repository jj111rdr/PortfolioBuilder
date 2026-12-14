// Education history as simple cards.
import { education } from "../data/education";
import Section from "./common/Section";
import "./Education.css";

export default function Education() {
  return (
    <Section id="education" index="05" title="Education">
      <div className="education">
        {education.map((edu, i) => (
          <article key={i} className="edu-card">
            <div className="edu-card__main">
              <h3>{edu.institution}</h3>
              <p className="edu-card__degree">{edu.degree}</p>
              <p className="edu-card__result accent">{edu.result}</p>
            </div>
            <p className="edu-card__meta">
              {edu.period}
              <br />
              {edu.location}
            </p>
          </article>
        ))}
      </div>
    </Section>
  );
}
