// Edits a LIST of items (jobs, projects, skill groups, schools).
// Each item is a small card of fields, with Move up / Move down / Remove,
// and an "+ Add" button at the bottom.
//
// It's driven by a `fields` config instead of hardcoded inputs, so one
// component serves every section. Field types:
//   "text"     — one-line <input>
//   "textarea" — multi-line text (a paragraph)
//   "lines"    — a LIST of strings, edited as one entry per line
//   "image"    — one optional picture (see ImageUploadField); the item stores its path
//
// IMPORTANT React idea — immutability: we never change `items` in place.
// Every edit builds a NEW array and hands it to onChange(); the parent stores
// it in state, and React re-renders. (Mutating the old array would NOT
// trigger a re-render, because React compares by reference.)
import FormField from "../auth/FormField";
import ImageUploadField from "./ImageUploadField";
import "./ItemListEditor.css";

export default function ItemListEditor({
  idPrefix,      // keeps input ids unique across sections, e.g. "experience"
  items,
  fields,
  emptyItem,     // what "+ Add" inserts
  itemTitle,     // (item, index) => card heading
  addLabel,
  onChange,      // (newItems) => void
  onUploadingChange, // passed to image fields, so the page can block Save mid-upload
  onUploaded,        // passed to image fields (see ImageUploadField)
  locked = false,    // true while an image uploads: no reorder/remove/add, so the
                     // finished upload lands on the right item
}) {
  function updateField(index, key, value) {
    // .map returns a new array; `{ ...item, [key]: value }` a new object.
    onChange(items.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function remove(index) {
    onChange(items.filter((_, i) => i !== index));
  }

  function move(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    // Swap the two neighbours (array destructuring swap).
    [copy[index], copy[target]] = [copy[target], copy[index]];
    onChange(copy);
  }

  function add() {
    // structuredClone = a deep copy, so new items never share inner arrays.
    onChange([...items, structuredClone(emptyItem)]);
  }

  return (
    <div className="item-list">
      {items.length === 0 && <p className="item-list__empty">Nothing here yet.</p>}

      {items.map((item, index) => (
        <div className="item-list__card" key={index}>
          <div className="item-list__card-head">
            <h3>{itemTitle(item, index)}</h3>
            <div className="item-list__actions">
              <button type="button" onClick={() => move(index, -1)} disabled={locked || index === 0}
                aria-label="Move up" title="Move up">↑</button>
              <button type="button" onClick={() => move(index, 1)}
                disabled={locked || index === items.length - 1} aria-label="Move down" title="Move down">↓</button>
              <button type="button" className="item-list__remove" onClick={() => remove(index)}
                disabled={locked}>
                Remove
              </button>
            </div>
          </div>

          <div className="item-list__fields">
            {fields.map((field) => {
              const id = `${idPrefix}-${index}-${field.key}`;
              const value = item[field.key];
              if (field.type === "image") {
                return (
                  <div key={field.key} className="item-list__wide">
                    <ImageUploadField
                      label={field.label}
                      hint={field.hint}
                      value={value}
                      onChange={(path) => updateField(index, field.key, path)}
                      onUploadingChange={onUploadingChange}
                      onUploaded={onUploaded}
                    />
                  </div>
                );
              }
              return (
                <div key={field.key} className={field.wide ? "item-list__wide" : ""}>
                  <FormField label={field.label} htmlFor={id} hint={field.hint}>
                    {field.type === "text" ? (
                      <input
                        id={id}
                        type="text"
                        value={value}
                        placeholder={field.placeholder}
                        onChange={(e) => updateField(index, field.key, e.target.value)}
                      />
                    ) : (
                      <textarea
                        id={id}
                        rows={field.rows ?? 4}
                        placeholder={field.placeholder}
                        // "lines": the array is shown one entry per line, and every
                        // keystroke splits the text back into an array.
                        value={field.type === "lines" ? value.join("\n") : value}
                        onChange={(e) =>
                          updateField(
                            index,
                            field.key,
                            field.type === "lines" ? e.target.value.split("\n") : e.target.value,
                          )
                        }
                      />
                    )}
                  </FormField>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <button type="button" className="item-list__add" onClick={add} disabled={locked}>
        + {addLabel}
      </button>
    </div>
  );
}
