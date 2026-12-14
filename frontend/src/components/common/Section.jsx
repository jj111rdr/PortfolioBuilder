// Reusable section shell: gives every section a consistent id (for nav
// anchors), a numbered heading, and standard spacing. Children are the
// section's actual content.
import "./Section.css";

export default function Section({ id, index, title, altBg = false, children }) {
  return (
    <section id={id} className={`section ${altBg ? "section--alt" : ""}`}>
      <div className="section__inner">
        <h2 className="section__title">
          {index != null && <span className="section__index">{index}.</span>}
          {title}
        </h2>
        {children}
      </div>
    </section>
  );
}
