import { motion } from "motion/react";
import { ArrowIcon } from "../shared/Icons.jsx";
import { Reveal } from "../shared/Reveal.jsx";
import { staggerChild, staggerParent } from "../shared/motion.js";
import "./About.css";

export function AboutPage({ onReadStories }) {
  return (
    <section className="about-page">
      <motion.div
        className="about-hero"
        variants={staggerParent}
        initial="hidden"
        animate="show"
      >
        <motion.p className="eyebrow" variants={staggerChild}>
          <span className="eyebrow-dot" /> A NOTE FROM US
        </motion.p>
        <motion.h1 variants={staggerChild}>
          Some things are easier to say after you’ve left.
        </motion.h1>
        <motion.p variants={staggerChild}>
          LinkedOut is a place for the truth behind the goodbye: the moments
          that didn’t fit in an exit interview, shared with people who get it.
        </motion.p>
      </motion.div>
      <div className="about-principles">
        <Reveal
          as="article"
          className="glass-panel about-principle"
          delay={0.0}
        >
          <span>01</span>
          <h2>Use a handle, not your real name.</h2>
          <p>
            Your chosen username appears on stories and replies. Your email is
            used to secure your account and verify it; it is not shown publicly.
          </p>
        </Reveal>
        <Reveal
          as="article"
          className="glass-panel about-principle"
          delay={0.09}
        >
          <span>02</span>
          <h2>Speak from your own experience.</h2>
          <p>
            Leave out names and identifying details—yours, your coworkers’, and
            your employer’s people. Be honest without putting someone at risk.
          </p>
        </Reveal>
        <Reveal
          as="article"
          className="glass-panel about-principle"
          delay={0.18}
        >
          <span>03</span>
          <h2>Take care of each other.</h2>
          <p>
            Stories and replies are public. Keep the conversation thoughtful,
            respect different experiences, and share only what you’re
            comfortable making public.
          </p>
        </Reveal>
      </div>
      <Reveal className="about-return">
        <a
          className="text-link"
          href="#stories"
          onClick={(event) => {
            event.preventDefault();
            onReadStories();
          }}
        >
          Back to the stories <ArrowIcon />
        </a>
      </Reveal>
    </section>
  );
}
