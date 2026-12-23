// ============================================================
//  PORTFOLIO DRAFT — converts between the saved portfolio JSON and
//  the shape the edit form works with. Pure functions, no React.
//
//  toDraft():   saved portfolio -> predictable form state
//               (every field exists, every list is an array of strings)
//  fromDraft(): form state -> clean JSON to save
//               (trimmed text, blank lines and empty entries removed)
//
//  Why: the AI output varies a little (e.g. a job's bullets may arrive as
//  "highlights": [...] or as one "description" string). The form shouldn't
//  care — it always gets the same shape.
// ============================================================

export const CONTACT_FIELDS = [
  { key: "email", label: "Email", placeholder: "you@example.com" },
  { key: "phone", label: "Phone / WhatsApp", placeholder: "+92 300 1234567" },
  { key: "location", label: "Location", placeholder: "Lahore, Pakistan" },
  { key: "linkedin", label: "LinkedIn", placeholder: "linkedin.com/in/you" },
  { key: "github", label: "GitHub", placeholder: "github.com/you" },
  { key: "website", label: "Website", placeholder: "yoursite.com" },
  { key: "facebook", label: "Facebook", placeholder: "facebook.com/you" },
  { key: "instagram", label: "Instagram", placeholder: "instagram.com/you" },
  { key: "twitter", label: "X (Twitter)", placeholder: "x.com/you" },
];

// Blank items, used by the "+ Add" buttons.
export const EMPTY_ITEMS = {
  experience: { role: "", company: "", startDate: "", endDate: "", highlights: [], image: "" },
  projects: { name: "", description: "", technologies: [], url: "", image: "" },
  skills: { category: "", items: [] },
  education: { institution: "", degree: "", startDate: "", endDate: "" },
};

const text = (value) => (typeof value === "string" ? value : value == null ? "" : String(value));

const list = (value) => (Array.isArray(value) ? value : []);

// A list of strings. Accepts an array, or a single string (-> one entry).
const lines = (value) =>
  Array.isArray(value) ? value.map(text) : typeof value === "string" && value ? [value] : [];

/** Saved portfolio (PortfolioResponseDto) -> form state. */
export function toDraft(portfolio) {
  const content = portfolio?.content ?? {};
  const contact = content.contact ?? {};

  return {
    headline: text(portfolio?.headline),
    // Keep every other key the content has, so saving never drops data the
    // form doesn't know about (e.g. a field added to the AI schema later).
    extra: content,
    bio: text(content.bio),
    // Optional images: a root-relative path from /UploadImage, or "" for none.
    photo: text(content.photo),
    contact: Object.fromEntries(
      CONTACT_FIELDS.map(({ key }) => [
        key,
        // Older portfolios may have the number under "whatsapp" only.
        key === "phone" ? text(contact.phone || contact.whatsapp) : text(contact[key]),
      ]),
    ),
    experience: list(content.experience).map((job) => ({
      role: text(job.role),
      company: text(job.company),
      startDate: text(job.startDate),
      endDate: text(job.endDate),
      highlights: lines(job.highlights ?? job.description),
      image: text(job.image),
    })),
    projects: list(content.projects).map((project) => ({
      name: text(project.name),
      description: text(project.description),
      technologies: lines(project.technologies ?? project.tech),
      url: text(project.url ?? project.link),
      image: text(project.image),
    })),
    skills: list(content.skills).map((group) => ({
      category: text(group.category),
      items: lines(group.items),
    })),
    education: list(content.education).map((school) => ({
      institution: text(school.institution),
      degree: text(school.degree),
      startDate: text(school.startDate),
      endDate: text(school.endDate),
    })),
    // Achievements are plain strings; older ones may be { title, detail }.
    achievements: list(content.achievements).map((item) =>
      typeof item === "string" ? item : [item?.title, item?.detail].filter(Boolean).join(" — "),
    ),
  };
}

// ---- Cleaning for save ----

const cleanLines = (values) => values.map((value) => value.trim()).filter(Boolean);

// Trim every string field of an object, and clean its string-list fields.
function cleanItem(item) {
  return Object.fromEntries(
    Object.entries(item).map(([key, value]) => [
      key,
      Array.isArray(value) ? cleanLines(value) : value.trim(),
    ]),
  );
}

// No image = no "image" key at all, so the saved JSON stays tidy.
function dropEmptyImage(item) {
  if (item.image) return item;
  const { image: _unused, ...rest } = item;
  return rest;
}

// An item where the user filled in nothing at all is dropped.
function hasContent(item) {
  return Object.values(item).some((value) =>
    Array.isArray(value) ? value.length > 0 : value !== "",
  );
}

const cleanList = (items) => items.map(cleanItem).filter(hasContent).map(dropEmptyImage);

/** Form state -> { headline, content } ready for PUT /api/Portfolio/EditPortfolio. */
export function fromDraft(draft) {
  const contact = cleanItem(draft.contact);
  // The site shows the phone as a WhatsApp link, so store it under both keys.
  contact.whatsapp = contact.phone;

  // Start from every key the portfolio had, minus the old photo (re-added below if set).
  const { photo: _oldPhoto, ...extra } = draft.extra;
  const photo = draft.photo.trim();

  return {
    headline: draft.headline.trim(),
    content: {
      ...extra,
      ...(photo && { photo }),
      bio: draft.bio.trim(),
      contact,
      experience: cleanList(draft.experience),
      projects: cleanList(draft.projects),
      skills: cleanList(draft.skills),
      education: cleanList(draft.education),
      achievements: cleanLines(draft.achievements),
    },
  };
}
