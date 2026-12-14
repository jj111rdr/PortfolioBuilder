// Work history as a vertical timeline. Maps over the experience data.
import { experience } from "../data/experience";
import Section from "./common/Section";
import "./Experience.css";

export default function Experience() {
  return (
    <Section id="experience" index="02" title="Where I've Worked" altBg>
      <div className="timeline">
        {experience.map((job, i) => (
          <article key={i} className="timeline__item">
            <div className="timeline__marker" />
            <div className="timeline__content">
              <header className="timeline__head">
                <h3>
                  {job.role} <span className="accent">@ {job.company}</span>
                </h3>
                <p className="timeline__meta">
                  {job.period} · {job.location}
                </p>
              </header>
              <ul className="timeline__bullets">
                {job.highlights.map((point, j) => (
                  <li key={j}>{point}</li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </Section>
  );
}
