"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { site } from "@/data/site";
import { ArrowUpRightIcon, CloseIcon, GithubIcon, MailIcon } from "./icons";

type CommandGroup = "Navigate" | "Projects" | "Actions";

type Command = {
  id: string;
  group: CommandGroup;
  label: string;
  hint: string;
  keywords: string;
  glyph: ReactNode;
  run: () => void;
};

const GROUP_ORDER: CommandGroup[] = ["Navigate", "Projects", "Actions"];

export default function CommandPalette({
  open,
  onOpenChange,
  onNavigate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (id: string) => void;
}) {
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const firstOpenRef = useRef(false);

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(site.socials.email);
      setNotice("Email copied to clipboard");
    } catch {
      setNotice(site.socials.email);
    }
  }, []);

  const commands = useMemo<Command[]>(() => {
    const navigation: Command[] = [
      {
        id: "nav-home",
        group: "Navigate",
        label: "Home",
        hint: "Back to the top",
        keywords: "home top start intro hero",
        glyph: <span className="font-mono text-sm">⌂</span>,
        run: () => onNavigate("home"),
      },
      {
        id: "nav-about",
        group: "Navigate",
        label: "About",
        hint: "Who I am",
        keywords: "about bio story me introduction",
        glyph: <span className="font-mono text-sm">◎</span>,
        run: () => onNavigate("about"),
      },
      {
        id: "nav-technologies",
        group: "Navigate",
        label: "Technologies",
        hint: "My toolkit",
        keywords: "tech stack skills tools technologies",
        glyph: <span className="font-mono text-sm">⌘</span>,
        run: () => onNavigate("technologies"),
      },
      {
        id: "nav-projects",
        group: "Navigate",
        label: "Projects",
        hint: "Things I've built",
        keywords: "projects work portfolio builds creations",
        glyph: <span className="font-mono text-sm">▦</span>,
        run: () => onNavigate("projects"),
      },
      {
        id: "nav-build",
        group: "Navigate",
        label: "The Build",
        hint: "How this site works",
        keywords: "build behind the build under the hood engineering how made animation scroll cursor",
        glyph: <span className="font-mono text-sm">⌁</span>,
        run: () => onNavigate("build"),
      },
      {
        id: "nav-contact",
        group: "Navigate",
        label: "Contact",
        hint: "Say hello",
        keywords: "contact email hello reach get in touch",
        glyph: <MailIcon className="h-4 w-4" />,
        run: () => onNavigate("contact"),
      },
    ];

    const projects: Command[] = site.projects
      .filter((project) => Boolean(project.live))
      .map((project) => ({
        id: `project-${project.title}`,
        group: "Projects",
        label: project.title,
        hint: `${project.tag} — opens in a new tab`,
        keywords: `${project.title} ${project.tag} ${project.stack.join(" ")} project live site`,
        glyph: <ArrowUpRightIcon className="h-4 w-4" />,
        run: () => {
          if (project.live) window.open(project.live, "_blank", "noopener,noreferrer");
        },
      }));

    const actions: Command[] = [
      {
        id: "action-email",
        group: "Actions",
        label: "Copy email address",
        hint: site.socials.email,
        keywords: "copy email mail address contact clipboard",
        glyph: <MailIcon className="h-4 w-4" />,
        run: () => {
          void copyEmail();
        },
      },
      {
        id: "action-archive",
        group: "Actions",
        label: "Open project archive",
        hint: "All builds & experiments",
        keywords: "archive all projects hub showcase work",
        glyph: <ArrowUpRightIcon className="h-4 w-4" />,
        run: () => window.open(site.showcaseUrl, "_blank", "noopener,noreferrer"),
      },
      {
        id: "action-github",
        group: "Actions",
        label: "Open GitHub",
        hint: site.socials.github,
        keywords: "github code repositories source",
        glyph: <GithubIcon className="h-4 w-4" />,
        run: () => window.open(site.socials.github, "_blank", "noopener,noreferrer"),
      },
      {
        id: "action-easter-eggs",
        group: "Actions",
        label: "Toggle easter eggs",
        hint: "Konami code + achievement toasts",
        keywords: "easter egg konami achievement toast toggle secret surprise fun",
        glyph: <span className="font-mono text-sm">✦</span>,
        run: () => {
          let next = true;
          try {
            const stored = localStorage.getItem("afraz:easter-eggs");
            next = stored === "off";
            localStorage.setItem("afraz:easter-eggs", next ? "on" : "off");
          } catch {
            /* storage unavailable — still flip for this session */
          }
          window.dispatchEvent(
            new CustomEvent("afraz:easter-toggle", { detail: { enabled: next } }),
          );
        },
      },
    ];

    return [...navigation, ...projects, ...actions];
  }, [copyEmail, onNavigate]);

  const filtered = useMemo(() => {
    const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return commands;
    return commands.filter((command) => {
      const haystack = `${command.label} ${command.hint} ${command.keywords}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [commands, query]);

  const grouped = useMemo(
    () =>
      GROUP_ORDER.map((group) => ({
        group,
        items: filtered
          .map((command, index) => ({ command, index }))
          .filter(({ command }) => command.group === group),
      })).filter(({ items }) => items.length > 0),
    [filtered],
  );

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      setQuery("");
      setActive(0);
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (open) {
      restoreFocusRef.current = document.activeElement as HTMLElement | null;
      if (!firstOpenRef.current) {
        firstOpenRef.current = true;
        window.dispatchEvent(new CustomEvent("afraz:first-palette"));
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      restoreFocusRef.current?.focus();
      restoreFocusRef.current = null;
    }
    window.dispatchEvent(
      new CustomEvent("afraz:palette-state", { detail: { open } }),
    );
  }, [open]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(!open);
        return;
      }
      if (event.key === "Escape" && open) {
        event.preventDefault();
        onOpenChange(false);
        return;
      }
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        Boolean(target?.isContentEditable);
      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        onOpenChange(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenChange, open]);

  useEffect(() => {
    if (!open) return;
    const option = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    option?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  const runCommand = useCallback(
    (command: Command) => {
      window.dispatchEvent(
        new CustomEvent("afraz:command-run", {
          detail: { label: command.label, id: command.id },
        }),
      );
      command.run();
      onOpenChange(false);
    },
    [onOpenChange],
  );

  const trapFocus = useCallback((backwards: boolean) => {
    const focusable = Array.from(
      panelRef.current?.querySelectorAll<HTMLElement>(
        'input, button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
      ) ?? [],
    ).filter((element) => element.offsetParent !== null);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (backwards && document.activeElement === first) {
      last.focus();
    } else if (!backwards && document.activeElement === last) {
      first.focus();
    }
  }, []);

  const onInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((current) => (current + 1) % Math.max(1, filtered.length));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive(
        (current) => (current - 1 + Math.max(1, filtered.length)) % Math.max(1, filtered.length),
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      const command = filtered[active];
      if (command) runCommand(command);
    } else if (event.key === "Escape") {
      event.preventDefault();
      onOpenChange(false);
    } else if (event.key === "Tab") {
      event.preventDefault();
      trapFocus(event.shiftKey);
    }
  };

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            className="cinematic-hide fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh] sm:pt-[16vh]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
          >
            <div
              className="absolute inset-0 bg-black/70 backdrop-blur-md"
              onClick={() => onOpenChange(false)}
              aria-hidden="true"
            />

            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Command palette"
              initial={reduced ? false : { opacity: 0, y: -14, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: reduced ? 0 : 0.22, ease: [0.21, 0.47, 0.32, 0.98] }}
              className="relative w-full max-w-xl overflow-hidden rounded-2xl border border-primary/25 bg-[#080d05]/95 shadow-[0_0_70px_rgba(163,230,53,0.12)] backdrop-blur-xl"
            >
              <div className="flex items-center gap-3 border-b border-white/10 px-4 py-4 sm:px-5">
                <span aria-hidden="true" className="font-mono text-lg text-primary">
                  &gt;
                </span>
                <input
                  ref={inputRef}
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActive(0);
                  }}
                  onKeyDown={onInputKeyDown}
                  type="text"
                  role="combobox"
                  aria-expanded="true"
                  aria-controls="command-palette-list"
                  aria-autocomplete="list"
                  aria-activedescendant={
                    filtered[active] ? `cmd-${filtered[active].id}` : undefined
                  }
                  placeholder="Type a command or search..."
                  className="min-w-0 flex-1 bg-transparent font-mono text-sm text-white outline-none placeholder:text-slate-500 sm:text-base"
                />
                <button
                  type="button"
                  onClick={() => onOpenChange(false)}
                  aria-label="Close command palette"
                  data-cursor-label="CLOSE"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-white/10 text-slate-500 transition-colors hover:border-primary/40 hover:text-primary"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>

              <div
                ref={listRef}
                id="command-palette-list"
                role="listbox"
                aria-label="Commands"
                className="no-scrollbar max-h-[min(52vh,26rem)] overflow-y-auto p-2"
              >
                {grouped.length === 0 ? (
                  <p className="px-3 py-8 text-center font-mono text-sm text-slate-500">
                    No matches. Try <span className="text-primary">about</span> or{" "}
                    <span className="text-primary">email</span>.
                  </p>
                ) : (
                  grouped.map(({ group, items }) => (
                    <div key={group}>
                      <p className="px-3 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.25em] text-slate-500">
                        {group}
                      </p>
                      {items.map(({ command, index }) => (
                        <button
                          key={command.id}
                          id={`cmd-${command.id}`}
                          type="button"
                          role="option"
                          aria-selected={active === index}
                          data-index={index}
                          data-cursor-label="RUN"
                          onMouseEnter={() => setActive(index)}
                          onClick={() => runCommand(command)}
                          className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                            active === index
                              ? "bg-primary/10 text-white"
                              : "text-slate-300 hover:bg-white/5"
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                              active === index
                                ? "border-primary/40 bg-primary/15 text-primary"
                                : "border-white/10 bg-white/5 text-slate-400"
                            }`}
                          >
                            {command.glyph}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">
                              {command.label}
                            </span>
                            <span className="block truncate font-mono text-[11px] text-slate-500">
                              {command.hint}
                            </span>
                          </span>
                          <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-slate-600" />
                        </button>
                      ))}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-3 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500 sm:px-5">
                <span>
                  <span className="text-primary">↑↓</span> navigate &nbsp;·&nbsp;{" "}
                  <span className="text-primary">↵</span> select
                </span>
                <span>
                  <span className="text-primary">esc</span> close
                </span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="cinematic-hide pointer-events-none fixed bottom-6 left-1/2 z-[85] -translate-x-1/2">
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: reduced ? 0 : 0.2 }}
              className="whitespace-nowrap rounded-full border border-primary/40 bg-[#080d05]/95 px-4 py-2 font-mono text-xs text-primary shadow-[0_0_24px_rgba(163,230,53,0.2)] backdrop-blur-md"
            >
              {notice}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
