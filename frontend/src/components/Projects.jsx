// Project cards. Featured projects get a highlighted border.
// A link button only renders when a project has a real `link`.
import { projects } from "../data/projects";
import Section from "./common/Section";
import "./Projects.css";

export default function Projects() {
  return (
    <Section id="projects" index="03" title="Things I've Built">
      <div className="projects">
        {projects.map((project, i) => (
          <article
            key={i}
            className={`project-card ${project.featured ? "project-card--featured" : ""}`}
          >
            <div className="project-card__top">
              <span className="project-card__folder">📁</span>
              {project.featured && (
                <span className="project-card__badge">Featured</span>
              )}
            </div>

            <h3 className="project-card__name">{project.name}</h3>
            <p className="project-card__desc">{project.description}</p>

            <ul className="project-card__tech">
              {project.tech.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>

            {project.link && (
              <a
                className="project-card__link"
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                View project →
              </a>
            )}
          </article>
        ))}
      </div>
    </Section>
  );
}
