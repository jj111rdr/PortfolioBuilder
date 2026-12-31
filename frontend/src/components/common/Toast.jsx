// A small message that pops up at the bottom of the screen, then goes away
// (the timing lives in useCopyWithToast). Renders nothing when there's no message.
// role="status" makes screen readers announce it without moving focus.
import "./Toast.css";

export default function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}
