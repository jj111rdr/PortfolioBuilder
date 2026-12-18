// One titled card on the edit page ("Basics", "Experience", …).
// `children` is whatever form controls the section contains.
import "./EditorSection.css";

export default function EditorSection({ title, description, children }) {
  return (
    <section className="editor-section">
      <header className="editor-section__head">
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </header>
      <div className="editor-section__body">{children}</div>
    </section>
  );
}
