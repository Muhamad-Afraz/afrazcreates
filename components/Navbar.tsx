"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { site } from "@/data/site";

const links = [
  { id: "about", label: "About" },
  { id: "technologies", label: "Technologies" },
  { id: "projects", label: "Projects" },
  { id: "build", label: "The Build" },
  { id: "contact", label: "Contact" },
];

export default function Navbar({
  activeId,
  onNavigate,
  hide = false,
  onOpenPalette,
}: {
  activeId: string;
  onNavigate: (id: string) => void;
  hide?: boolean;
  onOpenPalette?: () => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 2.4, duration: 0.6, ease: "easeOut" }}
      className="cinematic-hide fixed inset-x-0 top-0 z-50"
    >
      <motion.div
        animate={{ y: hide ? "-110%" : "0%", opacity: hide ? 0 : 1 }}
        transition={{ duration: 0.45, ease: "easeInOut" }}
        aria-hidden={hide}
        className={`border-b border-white/5 bg-bg/40 pt-[env(safe-area-inset-top)] backdrop-blur-md ${
          hide ? "pointer-events-none" : ""
        }`}
      >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            onNavigate("home");
          }}
          data-cursor-label="TOP"
          className="group flex items-center gap-2.5"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-secondary font-mono text-sm font-black text-white shadow-[0_0_14px_rgba(163,230,53,0.45)] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
            {site.firstName.charAt(0)}
          </span>
          <span className="font-mono text-lg font-bold tracking-tight text-white">
            afraz
          </span>
          <span className="caret hidden h-5 w-[2px] sm:block" />
        </a>

        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("home");
            }}
            data-cursor-label="GO"
            className={`nav-link transition-colors hover:text-white ${
              activeId === "home" ? "text-white" : ""
            }`}
          >
            <span className="mr-1 font-mono text-xs text-primary">01.</span>
            Home
          </a>
          {links.map((link, i) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(link.id);
              }}
              data-cursor-label="GO"
              className={`nav-link transition-colors hover:text-white ${
                activeId === link.id ? "text-white" : ""
              }`}
            >
              <span className="mr-1 font-mono text-xs text-primary">0{i + 2}.</span>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenPalette}
            data-cursor-label="OPEN"
            aria-label="Open command palette"
            className="hidden items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11px] text-slate-400 transition-colors hover:border-primary/40 hover:text-primary sm:flex"
          >
            <span>⌘</span>
            <span>K</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 rounded-lg border border-white/10 text-white md:hidden"
          >
          <motion.span
            animate={open ? { rotate: 45, y: 4 } : { rotate: 0, y: 0 }}
            className="block h-0.5 w-5 bg-primary"
          />
          <motion.span
            animate={open ? { rotate: -45, y: -4 } : { rotate: 0, y: 0 }}
            className="block h-0.5 w-5 bg-secondary"
          />
        </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-white/5 md:hidden"
          >
            <div className="flex flex-col gap-1 px-6 py-4">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate("home");
                  setOpen(false);
                }}
                className="rounded-lg px-3 py-3 font-mono text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
              >
                <span className="mr-2 text-primary">01.</span>
                Home
              </a>
              {links.map((link, i) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(link.id);
                    setOpen(false);
                  }}
                  className="rounded-lg px-3 py-3 font-mono text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <span className="mr-2 text-primary">0{i + 2}.</span>
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  onOpenPalette?.();
                  setOpen(false);
                }}
                data-cursor-label="OPEN"
                className="mt-1 flex items-center justify-between rounded-lg border border-primary/20 bg-primary/[0.06] px-3 py-3 font-mono text-sm text-primary transition-colors hover:bg-primary/[0.12]"
              >
                <span>⌘K — Command palette</span>
                <span className="text-xs opacity-60">OPEN</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
      </motion.div>
    </motion.header>
  );
}
