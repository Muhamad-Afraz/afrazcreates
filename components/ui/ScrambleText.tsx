"use client";

import { useEffect, useRef } from "react";
import { useInView, useReducedMotion } from "framer-motion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!<>-_[]{}/=+*#";
const DURATION_MS = 650;

export default function ScrambleText({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { amount: 0.6, once: true });
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    // SSR renders the plain text, so there is no hydration mismatch. The
    // animation only ever writes to the DOM node after mount.
    if (!el || !inView || reduced) return;

    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const progress = Math.min(1, (now - start) / DURATION_MS);
      const revealed = Math.floor(progress * text.length);
      el.textContent =
        progress === 1
          ? text
          : text
              .split("")
              .map((char, i) =>
                i < revealed || char === " "
                  ? char
                  : GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
              )
              .join("");
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [inView, reduced, text]);

  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}
