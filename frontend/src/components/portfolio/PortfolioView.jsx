import SocialLinks from "../common/SocialLinks";
import { buildContactLinks, toSafeWebUrl } from "../../utils/contactLinks";
import { toImageSrc } from "../../utils/imageUrl";
import { useCopyWithToast } from "../../hooks/useCopyWithToast";
import Toast from "../common/Toast";
import "./PortfolioView.css";

function joinDates(startDate, endDate) {
  return [startDate, endDate].filter(Boolean).join(" — ");
}

function hasItems(list) {
  return Array.isArray(list) && list.length > 0;
}

function ExperienceList({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section id="experience" className="portfolio-view__section">
      <h2>Experience</h2>
      <div className="portfolio-view__timeline">
        {items.map((item, index) => {
          const period = item.period || joinDates(item.startDate, item.endDate);
          const image = toImageSrc(item.image); // null when there's no (valid) image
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
              {image && (
                <img
                  src={image}
                  alt={`${item.role || "Job"} at ${item.company || "company"}`}
                  className="portfolio-view__image portfolio-view__image--job"
                  loading="lazy"
                />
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
    <section id="projects" className="portfolio-view__section">
      <h2>Projects</h2>
      <div className="portfolio-view__grid">
        {items.map((item, index) => {
          const technologies = item.tech || item.technologies || [];
          // The URL came from an uploaded CV, so only allow safe http(s) links.
          const link = toSafeWebUrl(item.link || item.url);
          const image = toImageSrc(item.image);

          return (
            <article key={`${item.name}-${index}`}>
              {/* Screenshot at the top of the card, above the project name. */}
              {image && (
                <img
                  src={image}
                  alt={`Screenshot of ${item.name || "the project"}`}
                  className="portfolio-view__image portfolio-view__image--project"
                  loading="lazy"
                />
              )}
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
    <section id="skills" className="portfolio-view__section">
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
    <section id="education" className="portfolio-view__section">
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
    <section id="achievements" className="portfolio-view__section">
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
  // Hooks must run on EVERY render, so this sits above the early return below.
  const { copy, toast } = useCopyWithToast();

  if (!content) {
    return (
      <div className="portfolio-view__empty">
        No portfolio content has been generated yet.
      </div>
    );
  }

  // Portfolios generated before `contact` existed simply have none — that's fine,
  // buildContactLinks returns [] and the icon row is hidden.
  const contact = content.contact ?? {};
  const contactLinks = buildContactLinks(contact);
  // The cleaned address behind the email icon (null if the CV had no valid email).
  const emailLink = contactLinks.find((link) => link.key === "email");
  const emailAddress = emailLink ? emailLink.href.replace(/^mailto:/, "") : null;
  const photo = toImageSrc(content.photo);
  const displayName = portfolio.fullName || portfolio.username;

  // "View my work" jumps to Projects; if the CV had none, to Experience instead.
  const workSectionId = hasItems(content.projects)
    ? "projects"
    : hasItems(content.experience)
      ? "experience"
      : null;

  return (
    <article className="portfolio-view">
      {/* Same layout as Junaid's own Hero, so every portfolio feels consistent. */}
      <header className="portfolio-view__hero">
        {/* Photo left of the name, like Junaid's Hero. No photo → just the text. */}
        <div className="portfolio-view__intro">
          {photo && (
            <img src={photo} alt={`Photo of ${displayName}`} className="portfolio-view__photo" />
          )}
          <div className="portfolio-view__intro-text">
            <p className="portfolio-view__greeting">Hi, my name is</p>
            <h1>{displayName}.</h1>
            {portfolio.headline && <h2>{portfolio.headline}</h2>}
          </div>
        </div>
        {content.bio && <p className="portfolio-view__bio">{content.bio}</p>}

        {contact.location && (
          <p className="portfolio-view__location">📍 {contact.location}</p>
        )}

        {(workSectionId || emailAddress) && (
          <div className="portfolio-view__cta">
            {/* A plain <a href="#id"> scrolls to the element with that id on this page. */}
            {workSectionId && (
              <a href={`#${workSectionId}`} className="btn btn--primary">
                View my work
              </a>
            )}
            {/* Copies the email instead of opening an email app (many visitors
                have none set up). No email on the CV → no button at all. */}
            {emailAddress && (
              <button
                type="button"
                className="btn btn--ghost"
                onClick={() => copy(emailAddress, "Email address copied")}
              >
                Get in touch
              </button>
            )}
          </div>
        )}

        <SocialLinks
          links={contactLinks}
          className="portfolio-view__socials"
          // Same as "Get in touch": copy the address and say so.
          onEmailClick={(address) => copy(address, "Email address copied")}
        />
      </header>

      <ExperienceList items={content.experience} />
      <ProjectsList items={content.projects} />
      <SkillsList items={content.skills} />
      <EducationList items={content.education} />
      <AchievementsList items={content.achievements} />

      <Toast message={toast} />
    </article>
  );
}
