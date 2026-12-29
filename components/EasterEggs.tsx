"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

const KONAMI = [
  "ArrowUp",
  "ArrowUp",
  "ArrowDown",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "ArrowLeft",
  "ArrowRight",
  "b",
  "a",
];
const STORAGE_KEY = "afraz:easter-eggs";
const SHIFT_MS = 8000;

type Toast = { id: number; title: string; detail: string };

function eggsEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export default function EasterEggs() {
  const reduced = useReducedMotion();
  const [toast, setToast] = useState<Toast | null>(null);
  const seq = useRef(0);
  const progress = useRef(0);
  const shiftTimer = useRef(0);
  const toastTimer = useRef(0);

  const showToast = useCallback((title: string, detail: string) => {
    seq.current += 1;
    setToast({ id: seq.current, title, detail });
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!eggsEnabled()) return;
      const target = event.target as HTMLElement | null;
      if (
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        Boolean(target?.isContentEditable)
      )
        return;

      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (key === KONAMI[progress.current]) {
        progress.current += 1;
        if (progress.current !== KONAMI.length) return;
        progress.current = 0;
        if (reduced) {
          showToast("Easter egg found", "Accent shift skipped — reduced motion is on.");
          return;
        }
        document.documentElement.classList.add("konami-mode");
        window.clearTimeout(shiftTimer.current);
        shiftTimer.current = window.setTimeout(() => {
          document.documentElement.classList.remove("konami-mode");
        }, SHIFT_MS);
        showToast("Konami unlocked", "Accent shifted for 8 seconds.");
      } else {
        progress.current = key === KONAMI[0] ? 1 : 0;
      }
    };

    const onFirstPalette = () => {
      if (!eggsEnabled()) return;
      showToast("Achievement unlocked", "Power User — you found the command palette.");
    };

    const onToggle = (event: Event) => {
      const { enabled } = (event as CustomEvent<{ enabled: boolean }>).detail;
      showToast(
        enabled ? "Easter eggs on" : "Easter eggs off",
        enabled ? "Konami code is armed." : "Preference saved locally.",
      );
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("afraz:first-palette", onFirstPalette);
    window.addEventListener("afraz:easter-toggle", onToggle);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("afraz:first-palette", onFirstPalette);
      window.removeEventListener("afraz:easter-toggle", onToggle);
      window.clearTimeout(shiftTimer.current);
      window.clearTimeout(toastTimer.current);
      document.documentElement.classList.remove("konami-mode");
    };
  }, [reduced, showToast]);

  return (
    <div className="cinematic-hide pointer-events-none fixed left-1/2 top-[4.5rem] z-[95] w-[min(92vw,22rem)] -translate-x-1/2">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={reduced ? false : { opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: reduced ? 0 : 0.24, ease: "easeOut" }}
            role="status"
            className="flex items-center gap-3 rounded-xl border border-primary/40 bg-[#080d05]/95 px-4 py-3 shadow-[0_0_40px_rgba(163,230,53,0.2)] backdrop-blur-xl"
          >
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-primary/40 bg-primary/15 font-mono text-sm text-primary"
            >
              ✦
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-white">{toast.title}</span>
              <span className="block truncate font-mono text-[10px] text-slate-400">
                {toast.detail}
              </span>
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
