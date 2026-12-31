// useCopyWithToast() — copy some text and briefly show a message about it.
//
//   const { copy, toast } = useCopyWithToast();
//   <button onClick={() => copy(email, "Email address copied")}>…</button>
//   <Toast message={toast} />
//
// A custom hook bundles state + logic so several components can reuse it.
import { useEffect, useRef, useState } from "react";
import { copyText } from "../utils/clipboard";

const SHOW_FOR_MS = 2500;

export function useCopyWithToast() {
  const [toast, setToast] = useState("");
  const timer = useRef(null);

  // If the component disappears while a toast is showing, stop the timer.
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy(text, successMessage) {
    const ok = await copyText(text);
    // If copying is blocked, still show the text so the visitor can copy it by hand.
    setToast(ok ? `${successMessage}: ${text}` : `Couldn't copy automatically — ${text}`);
    clearTimeout(timer.current); // a second click restarts the countdown
    timer.current = setTimeout(() => setToast(""), SHOW_FOR_MS);
  }

  return { copy, toast };
}
