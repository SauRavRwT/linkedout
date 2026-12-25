import { motion } from "motion/react";

import { easeOutExpo } from "./motion.js";

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({
  as = "div",
  children,
  delay = 0,
  y = 22,
  amount = 0.2,
  className,
  ...rest
}) {
  const Component = motion[as];
  return (
    <Component
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.7, delay, ease: easeOutExpo }}
      {...rest}
    >
      {children}
    </Component>
  );
}
