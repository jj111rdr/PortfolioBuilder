// Junaid's own portfolio — the page at the site root ("/").
// Each section owns its own data + styles — this file just composes them.
import { useEffect } from "react";
import { profile } from "../data/profile";
import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import About from "../components/About";
import Experience from "../components/Experience";
import Projects from "../components/Projects";
import Skills from "../components/Skills";
import Education from "../components/Education";
import Achievements from "../components/Achievements";
import Contact from "../components/Contact";
import Footer from "../components/Footer";

export default function HomePage() {
  // Browser tab: "Junaid Javed" here; every other page keeps the default
  // "Portfolio Builder" from index.html. The cleanup (the returned function)
  // puts the default back when you leave this page.
  useEffect(() => {
    const previous = document.title;
    document.title = profile.name;
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Achievements />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
