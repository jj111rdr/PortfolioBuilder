// One optional image in the editor: preview + "Upload" / "Replace" / "Remove".
//
// Upload-on-select: as soon as the user picks a file we POST it to
// /api/Portfolio/UploadImage and get back a path. That path goes into the
// form state via onChange(path). Nothing is saved to the portfolio until the
// user clicks "Save changes" — the path simply rides along in the JSON.
//
// `value` is the stored path ("" = no image). `shape` picks the preview:
//   "circle" — the profile photo
//   "wide"   — a 16:9 experience/project image
import { useEffect, useId, useRef, useState } from "react";
import { uploadImage } from "../../api/portfolioApi";
import { toImageSrc } from "../../utils/imageUrl";
import "./ImageUploadField.css";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 3 * 1024 * 1024; // must match the backend's 3 MB limit

export default function ImageUploadField({
  label,
  value,
  onChange,          // (path) => void   — "" removes the image
  hint,              // e.g. "Best: 600 × 600 px"
  shape = "wide",
  onUploadingChange, // (isUploading) => void — lets the page block Save mid-upload
  onUploaded,        // (path) => void — every new file, so unused ones can be cleaned up
}) {
  const inputId = useId(); // a unique id for <label htmlFor>, even in lists
  // useRef = a handle on the real DOM <input>, so a styled button can open it.
  const fileInput = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  // An upload takes a second or two, and the user may keep typing meanwhile.
  // When it finishes we must call the LATEST onChange (which knows the latest
  // form state), not the one from the moment the file was picked.
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  const src = toImageSrc(value);

  async function handleFile(event) {
    const file = event.target.files?.[0];
    // Clear the input, so picking the SAME file again still fires onChange.
    event.target.value = "";
    if (!file) return;

    // Quick checks in the browser first (the server checks again — it's the real guard).
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError("Please choose a JPG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That image is larger than 3 MB. Please choose a smaller one.");
      return;
    }

    setError("");
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const path = await uploadImage(file);
      if (!toImageSrc(path)) throw new Error("The server returned an unexpected image address.");
      onUploaded?.(path);
      latestOnChange.current(path);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  return (
    <div className="image-field">
      <label className="image-field__label" htmlFor={inputId}>{label}</label>

      <div className={`image-field__body image-field__body--${shape}`}>
        <div className={`image-field__preview image-field__preview--${shape}`}>
          {src ? (
            <img src={src} alt="" />
          ) : (
            <span className="image-field__placeholder">No image</span>
          )}
        </div>

        <div className="image-field__side">
          {/* The real file input is hidden; the buttons below open it. */}
          <input
            ref={fileInput}
            id={inputId}
            type="file"
            accept=".jpg,.jpeg,.png,.webp"
            className="image-field__input"
            onChange={handleFile}
          />
          <div className="image-field__buttons">
            <button
              type="button"
              className="image-field__button"
              disabled={uploading}
              onClick={() => fileInput.current.click()}
            >
              {uploading ? "Uploading…" : src ? "Replace" : "Upload image"}
            </button>
            {src && !uploading && (
              <button
                type="button"
                className="image-field__button image-field__button--remove"
                onClick={() => onChange("")}
              >
                Remove
              </button>
            )}
          </div>
          {error ? (
            <p className="image-field__error" role="alert">{error}</p>
          ) : (
            <p className="image-field__hint">
              Optional. {hint} JPG, PNG or WEBP, up to 3 MB.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
