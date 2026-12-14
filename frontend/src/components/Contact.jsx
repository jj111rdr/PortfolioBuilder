// Closing call-to-action with an email button and social links.
import { profile } from "../data/profile";
import SocialLinks from "./common/SocialLinks";
import "./Contact.css";

export default function Contact() {
  return (
    <section id="contact" className="contact">
      <div className="contact__inner">
        <p className="contact__pre accent">What's next?</p>
        <h2 className="contact__title">Get In Touch</h2>
        <p className="contact__text">
          I'm always open to discussing new opportunities, interesting projects,
          or just talking tech. Whether you have a question or just want to say
          hi, my inbox is open — I'll do my best to get back to you.
        </p>

        <a className="btn btn--ghost contact__btn" href={`mailto:${profile.email}`}>
          Say Hello
        </a>

        <SocialLinks className="contact__socials" />
      </div>
    </section>
  );
}
