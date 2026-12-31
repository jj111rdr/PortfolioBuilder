// Closing call-to-action: WhatsApp + email cards, then the social icons.
// The hero's "Get in touch" button scrolls here (this section's id is "contact").
import { FaWhatsapp, FaEnvelope } from "react-icons/fa6";
import { profile } from "../data/profile";
import { toEmailHref, toWhatsAppHref } from "../utils/contactLinks";
import { useCopyWithToast } from "../hooks/useCopyWithToast";
import SocialLinks from "./common/SocialLinks";
import Toast from "./common/Toast";
import "./Contact.css";

// Each card: an icon, a label, the visible value, and what clicking does.
//  - WhatsApp: a LINK to https://wa.me/<number>, which opens a chat (the
//    WhatsApp app on phone/desktop, or WhatsApp Web).
//  - Email: a BUTTON that copies the address and says so. (A mailto: link
//    does nothing useful for visitors who have no email app set up.)
const CHANNELS = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    value: profile.whatsapp,
    href: toWhatsAppHref(profile.whatsapp),
    Icon: FaWhatsapp,
  },
  {
    key: "email",
    label: "Email",
    value: profile.email,
    copy: true,
    valid: Boolean(toEmailHref(profile.email)),
    Icon: FaEnvelope,
  },
].filter((channel) => channel.href || channel.valid); // hide any left blank in profile.js

export default function Contact() {
  const { copy, toast } = useCopyWithToast();

  return (
    <section id="contact" className="contact">
      <div className="contact__inner">
        <p className="contact__pre accent">What's next?</p>
        <h2 className="contact__title">Get In Touch</h2>
        <p className="contact__text">
          I'm always open to discussing new opportunities, interesting projects,
          or just talking tech. Whether you have a question or just want to say
          hi, message me on WhatsApp or drop me an email — I'll do my best to
          get back to you.
        </p>

        <div className="contact__channels">
          {CHANNELS.map(({ key, label, value, href, copy: copies, Icon }) => {
            const body = (
              <>
                <Icon className="contact__channel-icon" aria-hidden="true" />
                <span className="contact__channel-text">
                  <span className="contact__channel-label">
                    {label}
                    {copies && <span className="contact__channel-hint"> · click to copy</span>}
                  </span>
                  <span className="contact__channel-value">{value}</span>
                </span>
              </>
            );
            const className = `contact__channel contact__channel--${key}`;

            // A button for actions (copy), a link for going somewhere (WhatsApp).
            return copies ? (
              <button
                key={key}
                type="button"
                className={className}
                onClick={() => copy(value, "Email address copied")}
              >
                {body}
              </button>
            ) : (
              <a key={key} href={href} className={className} target="_blank" rel="noopener noreferrer">
                {body}
              </a>
            );
          })}
        </div>

        <SocialLinks className="contact__socials" />
      </div>

      <Toast message={toast} />
    </section>
  );
}
