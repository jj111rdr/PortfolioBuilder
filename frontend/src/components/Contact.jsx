// Closing call-to-action: WhatsApp + email cards, then the social icons.
// The hero's "Get in touch" button scrolls here (this section's id is "contact").
import { FaWhatsapp, FaEnvelope } from "react-icons/fa6";
import { profile } from "../data/profile";
import { toEmailHref, toWhatsAppHref } from "../utils/contactLinks";
import SocialLinks from "./common/SocialLinks";
import "./Contact.css";

// Each card: an icon, a label, the visible value, and where clicking goes.
//  - WhatsApp: https://wa.me/<number> opens a chat (WhatsApp app on phone/desktop,
//    or WhatsApp Web).
//  - Email: mailto: opens the visitor's email app with the address filled in.
const CHANNELS = [
  {
    key: "whatsapp",
    label: "WhatsApp",
    value: profile.whatsapp,
    href: toWhatsAppHref(profile.whatsapp),
    Icon: FaWhatsapp,
    newTab: true,
  },
  {
    key: "email",
    label: "Email",
    value: profile.email,
    href: toEmailHref(profile.email),
    Icon: FaEnvelope,
    newTab: false,
  },
].filter((channel) => channel.href); // hide any channel left blank in profile.js

export default function Contact() {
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
          {CHANNELS.map(({ key, label, value, href, Icon, newTab }) => (
            <a
              key={key}
              href={href}
              className={`contact__channel contact__channel--${key}`}
              {...(newTab && { target: "_blank", rel: "noopener noreferrer" })}
            >
              <Icon className="contact__channel-icon" aria-hidden="true" />
              <span className="contact__channel-text">
                <span className="contact__channel-label">{label}</span>
                <span className="contact__channel-value">{value}</span>
              </span>
            </a>
          ))}
        </div>

        <SocialLinks className="contact__socials" />
      </div>
    </section>
  );
}
