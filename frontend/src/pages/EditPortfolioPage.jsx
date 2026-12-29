// "/build/edit" — edit every part of the logged-in user's portfolio.
//
// Flow: load the saved portfolio -> convert it to a "draft" (form state, see
// utils/portfolioDraft.js) -> the user edits the draft -> Save converts it back
// and PUTs it to /api/Portfolio/EditPortfolio -> back to /build.
//
// The whole form is ONE state object (`draft`). Each section gets its slice
// and an onChange that replaces just that slice — see updateDraft().
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import AppTopBar from "../components/common/AppTopBar";
import EditorSection from "../components/editor/EditorSection";
import ItemListEditor from "../components/editor/ItemListEditor";
import ImageUploadField from "../components/editor/ImageUploadField";
import FormField from "../components/auth/FormField";
import { deleteImage, getPortfolio, updatePortfolio } from "../api/portfolioApi";
import { collectImagePaths } from "../utils/imageUrl";
import { useAuth } from "../auth/useAuth";
import { CONTACT_FIELDS, EMPTY_ITEMS, fromDraft, toDraft } from "../utils/portfolioDraft";
import "./EditPortfolioPage.css";

// Recommended image sizes (shown as hints). 16:9 matches how the cards crop
// the picture; 1200 px wide stays sharp on high-DPI (retina) screens.
const PHOTO_HINT = "Best: a square photo, 600 × 600 px.";
const WIDE_IMAGE_HINT = "Best: 1200 × 675 px (16:9, landscape).";

// What each list section's cards contain. `wide` = spans both columns.
const EXPERIENCE_FIELDS = [
  { key: "role", label: "Role", type: "text", placeholder: "Software Engineer" },
  { key: "company", label: "Company", type: "text", placeholder: "Acme Inc." },
  { key: "startDate", label: "Start", type: "text", placeholder: "Jan 2022" },
  { key: "endDate", label: "End", type: "text", placeholder: "Present" },
  {
    key: "highlights", label: "Highlights", type: "lines", wide: true, rows: 6,
    hint: "One bullet point per line.",
  },
  { key: "image", label: "Image", type: "image", hint: WIDE_IMAGE_HINT },
];

const PROJECT_FIELDS = [
  { key: "name", label: "Project name", type: "text", wide: true },
  { key: "description", label: "Description", type: "textarea", wide: true },
  { key: "technologies", label: "Technologies", type: "lines", hint: "One per line." },
  { key: "url", label: "Link (optional)", type: "text", placeholder: "github.com/you/project" },
  { key: "image", label: "Screenshot", type: "image", hint: WIDE_IMAGE_HINT },
];

const SKILL_FIELDS = [
  { key: "category", label: "Category", type: "text", placeholder: "Languages", wide: true },
  { key: "items", label: "Skills", type: "lines", wide: true, hint: "One skill per line." },
];

const EDUCATION_FIELDS = [
  { key: "institution", label: "Institution", type: "text", wide: true },
  { key: "degree", label: "Degree", type: "text", wide: true },
  { key: "startDate", label: "Start", type: "text", placeholder: "2018" },
  { key: "endDate", label: "End", type: "text", placeholder: "2022" },
];

export default function EditPortfolioPage() {
  const navigate = useNavigate();
  const { user } = useAuth(); // RequireAuth guarantees a logged-in user
  const username = user.username;

  const [draft, setDraft] = useState(null);       // null until loaded
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  // How many images are uploading right now. While > 0, Save waits —
  // otherwise the portfolio would be saved without the new image.
  const [uploadCount, setUploadCount] = useState(0);
  const uploading = uploadCount > 0;

  function handleUploadingChange(isUploading) {
    setUploadCount((count) => count + (isUploading ? 1 : -1));
  }

  // ---- Image cleanup (so replaced/removed pictures don't pile up on the server) ----
  // useRef = a value that survives re-renders but doesn't cause one when changed.
  const savedImages = useRef(new Set());    // paths in the portfolio as saved on the server
  const uploadedImages = useRef(new Set()); // uploaded on this page, not saved yet

  function handleUploaded(path) {
    uploadedImages.current.add(path);
  }

  // Leaving the page (Cancel, Back, a link…) without saving: delete what was
  // uploaded here, since nothing points at it. After a save the set is empty.
  useEffect(() => {
    const uploaded = uploadedImages.current;
    return () => {
      uploaded.forEach((path) => deleteImage(path));
      uploaded.clear();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    getPortfolio(username)
      .then((portfolio) => {
        if (cancelled) return;
        if (!portfolio?.content) {
          // Nothing to edit yet — the dashboard shows the upload form.
          navigate("/build", { replace: true });
          return;
        }
        savedImages.current = collectImagePaths(portfolio.content);
        setDraft(toDraft(portfolio));
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      });

    return () => {
      cancelled = true;
    };
  }, [username, navigate]);

  // Replace ONE top-level part of the draft, keep the rest.
  // The function form of setDraft (prev => …) always sees the latest state.
  function updateDraft(key, value) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function updateContact(key, value) {
    setDraft((prev) => ({ ...prev, contact: { ...prev.contact, [key]: value } }));
  }

  async function handleSave(event) {
    event.preventDefault();
    setSaveError("");
    setSaving(true);
    try {
      const changes = fromDraft(draft);
      await updatePortfolio(changes);

      // Saved. NOW (never before — a failed save must not lose a picture)
      // delete files the portfolio no longer uses: replaced/removed ones, and
      // uploads that were replaced again before saving.
      const stillUsed = collectImagePaths(changes.content);
      for (const path of [...savedImages.current, ...uploadedImages.current]) {
        if (!stillUsed.has(path)) deleteImage(path);
      }
      savedImages.current = stillUsed;
      uploadedImages.current.clear();

      // Back to the dashboard; it shows "Your changes were saved."
      navigate("/build", { state: { saved: true } });
    } catch (err) {
      // (An expired session never gets here: RequireAuth sends the user to /login.)
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="edit-page">
      <AppTopBar>
        <Link to="/build" className="app-top-bar__link">← Back to dashboard</Link>
      </AppTopBar>

      <main className="edit-page__main">
        <p className="edit-page__eyebrow">Edit portfolio</p>
        <h1>Make it yours</h1>
        <p className="edit-page__intro">
          Fix anything the AI got wrong, add what it missed. Empty entries are
          removed when you save.
        </p>

        {loadError && <p className="edit-page__alert" role="alert">{loadError}</p>}
        {!draft && !loadError && <p className="edit-page__loading">Loading…</p>}

        {draft && (
          <form className="edit-page__form" onSubmit={handleSave}>
            <EditorSection title="Basics" description="The top of your portfolio.">
              <ImageUploadField
                label="Profile photo"
                shape="circle"
                hint={PHOTO_HINT}
                value={draft.photo}
                onChange={(path) => updateDraft("photo", path)}
                onUploadingChange={handleUploadingChange}
                onUploaded={handleUploaded}
              />
              <FormField label="Headline" htmlFor="edit-headline" hint="e.g. Senior .NET Engineer">
                <input
                  id="edit-headline"
                  type="text"
                  value={draft.headline}
                  onChange={(e) => updateDraft("headline", e.target.value)}
                />
              </FormField>
              <FormField label="About you" htmlFor="edit-bio" hint="2–3 sentences, first person.">
                <textarea
                  id="edit-bio"
                  rows={5}
                  value={draft.bio}
                  onChange={(e) => updateDraft("bio", e.target.value)}
                />
              </FormField>
            </EditorSection>

            <EditorSection
              title="Contact & links"
              description="Shown as icons under your name. Leave blank to hide. Your phone number is shown as a WhatsApp link."
            >
              <div className="edit-page__grid">
                {CONTACT_FIELDS.map(({ key, label, placeholder }) => (
                  <FormField key={key} label={label} htmlFor={`edit-contact-${key}`}>
                    <input
                      id={`edit-contact-${key}`}
                      type="text"
                      value={draft.contact[key]}
                      placeholder={placeholder}
                      onChange={(e) => updateContact(key, e.target.value)}
                    />
                  </FormField>
                ))}
              </div>
            </EditorSection>

            <EditorSection title="Experience">
              <ItemListEditor
                idPrefix="experience"
                items={draft.experience}
                fields={EXPERIENCE_FIELDS}
                emptyItem={EMPTY_ITEMS.experience}
                itemTitle={(job, i) => job.role || job.company || `Job ${i + 1}`}
                addLabel="Add job"
                onChange={(items) => updateDraft("experience", items)}
                onUploadingChange={handleUploadingChange}
                locked={uploading}
                onUploaded={handleUploaded}
              />
            </EditorSection>

            <EditorSection title="Projects">
              <ItemListEditor
                idPrefix="projects"
                items={draft.projects}
                fields={PROJECT_FIELDS}
                emptyItem={EMPTY_ITEMS.projects}
                itemTitle={(project, i) => project.name || `Project ${i + 1}`}
                addLabel="Add project"
                onChange={(items) => updateDraft("projects", items)}
                onUploadingChange={handleUploadingChange}
                locked={uploading}
                onUploaded={handleUploaded}
              />
            </EditorSection>

            <EditorSection title="Skills">
              <ItemListEditor
                idPrefix="skills"
                items={draft.skills}
                fields={SKILL_FIELDS}
                emptyItem={EMPTY_ITEMS.skills}
                itemTitle={(group, i) => group.category || `Skill group ${i + 1}`}
                addLabel="Add skill group"
                onChange={(items) => updateDraft("skills", items)}
              />
            </EditorSection>

            <EditorSection title="Education">
              <ItemListEditor
                idPrefix="education"
                items={draft.education}
                fields={EDUCATION_FIELDS}
                emptyItem={EMPTY_ITEMS.education}
                itemTitle={(school, i) => school.institution || `School ${i + 1}`}
                addLabel="Add education"
                onChange={(items) => updateDraft("education", items)}
              />
            </EditorSection>

            <EditorSection title="Achievements" description="Certifications, awards, roles.">
              <FormField label="Achievements" htmlFor="edit-achievements" hint="One per line.">
                <textarea
                  id="edit-achievements"
                  rows={6}
                  value={draft.achievements.join("\n")}
                  onChange={(e) => updateDraft("achievements", e.target.value.split("\n"))}
                />
              </FormField>
            </EditorSection>

            {/* Sticky footer: Save stays reachable however far you scroll. */}
            <div className="edit-page__footer">
              {saveError && <p className="edit-page__alert" role="alert">{saveError}</p>}
              <div className="edit-page__footer-buttons">
                <Link to="/build" className="btn btn--ghost">Cancel</Link>
                <button type="submit" className="btn btn--primary" disabled={saving || uploading}>
                  {saving ? "Saving…" : uploading ? "Uploading image…" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
