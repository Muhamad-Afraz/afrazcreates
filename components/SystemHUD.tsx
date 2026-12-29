"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const CHAPTERS = [
  { id: "home", label: "HOME" },
  { id: "about", label: "ABOUT" },
  { id: "technologies", label: "TECH" },
  { id: "projects", label: "PROJECTS" },
  { id: "build", label: "THE BUILD" },
  { id: "contact", label: "CONTACT" },
] as const;

export default function SystemHUD({ activeId }: { activeId: string }) {
  const reduced = useReducedMotion();
  const [time, setTime] = useState("--:--");
  const index = Math.max(
    0,
    CHAPTERS.findIndex((chapter) => chapter.id === activeId),
  );
  const chapter = CHAPTERS[index];

  useEffect(() => {
    const update = () =>
      setTime(
        new Intl.DateTimeFormat(undefined, {
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        }).format(new Date()),
      );
    update();
    const timer = window.setInterval(update, 15000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="cinematic-hide pointer-events-none fixed bottom-5 left-5 z-40 hidden sm:block"
      >
        <div className="rounded-xl border border-white/10 bg-bg/50 px-3 py-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-md">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary/60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_#a3e635]" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
              Available
            </span>
            <span className="ml-1 h-3 w-px bg-white/10" />
            <span className="font-mono text-[10px] tracking-widest text-slate-500">
              {time}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2.5">
            <span className="font-mono text-[10px] tracking-[0.14em] text-slate-600">
              {String(index + 1).padStart(2, "0")}/{String(CHAPTERS.length).padStart(2, "0")}
            </span>
            <span className="flex gap-1">
              {CHAPTERS.map((item, i) => (
                <span
                  key={item.id}
                  className={`h-0.5 w-3.5 rounded-full transition-all duration-300 ${
                    i <= index
                      ? "bg-primary shadow-[0_0_6px_rgba(163,230,53,0.6)]"
                      : "bg-white/10"
                  }`}
                />
              ))}
            </span>
            <AnimatePresence mode="wait">
              <motion.span
                key={chapter.id}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: reduced ? 0 : 0.18 }}
                className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-300"
              >
                {chapter.label}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="cinematic-hide pointer-events-none fixed bottom-5 left-5 z-40 sm:hidden"
      >
        <span className="block h-2 w-2 rounded-full bg-primary shadow-[0_0_8px_#a3e635]" />
      </div>
    </>
  );
}
