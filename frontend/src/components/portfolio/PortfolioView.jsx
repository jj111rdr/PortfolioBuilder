import "./PortfolioView.css";

function joinDates(startDate, endDate) {
  return [startDate, endDate].filter(Boolean).join(" — ");
}

function ExperienceList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="portfolio-view__section">
      <h2>Experience</h2>
      <div className="portfolio-view__timeline">
        {items.map((item, index) => {
          const period = item.period || joinDates(item.startDate, item.endDate);
          const highlights = Array.isArray(item.highlights)
            ? item.highlights
            : item.description
              ? [item.description]
              : [];

          return (
            <article key={`${item.company}-${item.role}-${index}`}>
              <h3>
                {item.role}
                {item.company && <span> @ {item.company}</span>}
              </h3>
              {(period || item.location) && (
                <p className="portfolio-view__meta">
                  {[period, item.location].filter(Boolean).join(" · ")}
                </p>
              )}
              {highlights.length > 0 && (
                <ul>
                  {highlights.map((highlight, highlightIndex) => (
                    <li key={highlightIndex}>{highlight}</li>
                  ))}
                </ul>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ProjectsList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="portfolio-view__section">
      <h2>Projects</h2>
      <div className="portfolio-view__grid">
        {items.map((item, index) => {
          const technologies = item.tech || item.technologies || [];
          const link = item.link || item.url;

          return (
            <article key={`${item.name}-${index}`}>
              <h3>{item.name}</h3>
              {item.description && <p>{item.description}</p>}
              {technologies.length > 0 && (
                <ul className="portfolio-view__tags">
                  {technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
              )}
              {link && (
                <a href={link} target="_blank" rel="noopener noreferrer">
                  View project →
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function SkillsList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="portfolio-view__section">
      <h2>Skills</h2>
      <div className="portfolio-view__grid">
        {items.map((item, index) => (
          <article key={`${item.category}-${index}`}>
            <h3>{item.category}</h3>
            {Array.isArray(item.items) && item.items.length > 0 && (
              <ul className="portfolio-view__tags">
                {item.items.map((skill) => (
                  <li key={skill}>{skill}</li>
                ))}
              </ul>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

function EducationList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="portfolio-view__section">
      <h2>Education</h2>
      <div className="portfolio-view__timeline">
        {items.map((item, index) => {
          const period =
            item.period || joinDates(item.startDate, item.endDate);

          return (
            <article key={`${item.institution}-${index}`}>
              <h3>{item.institution}</h3>
              {item.degree && <p>{item.degree}</p>}
              {(period || item.result) && (
                <p className="portfolio-view__meta">
                  {[period, item.result].filter(Boolean).join(" · ")}
                </p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

function AchievementsList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="portfolio-view__section">
      <h2>Achievements</h2>
      <ul className="portfolio-view__achievements">
        {items.map((item, index) => (
          <li key={index}>
            {typeof item === "string" ? (
              item
            ) : (
              <>
                <strong>{item.title}</strong>
                {item.detail && <span>{item.detail}</span>}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PortfolioView({ portfolio }) {
  const content = portfolio?.content;

  if (!content) {
    return (
      <div className="portfolio-view__empty">
        No portfolio content has been generated yet.
      </div>
    );
  }

  return (
    <article className="portfolio-view">
      <header className="portfolio-view__hero">
        <p>Portfolio of</p>
        <h1>{portfolio.fullName || portfolio.username}</h1>
        {portfolio.headline && <h2>{portfolio.headline}</h2>}
        {content.bio && <p className="portfolio-view__bio">{content.bio}</p>}
      </header>

      <ExperienceList items={content.experience} />
      <ProjectsList items={content.projects} />
      <SkillsList items={content.skills} />
      <EducationList items={content.education} />
      <AchievementsList items={content.achievements} />
    </article>
  );
}
