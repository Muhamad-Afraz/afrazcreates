"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { useReducedMotion } from "framer-motion";
import Reveal from "./ui/Reveal";
import SectionHeading from "./ui/SectionHeading";
import { site } from "@/data/site";

type Tab =
  | "overview"
  | "scroll"
  | "cursor"
  | "gate"
  | "shader"
  | "terminal";
type LogKind = "scroll" | "cursor" | "gate" | "bg" | "cmd" | "sys";
type LogEntry = { id: number; kind: LogKind; text: string; time: string };
type TerminalLine = { id: number; kind: "in" | "out" | "err"; text: string };
type BackgroundMode = "fallback" | "webgl";

const TABS: { id: Tab; label: string }[] = [
  { id: "overview", label: "OVERVIEW" },
  { id: "scroll", label: "SCROLL" },
  { id: "cursor", label: "CURSOR" },
  { id: "gate", label: "GATE" },
  { id: "shader", label: "SHADER" },
  { id: "terminal", label: "TERMINAL" },
];

const CHAPTERS = [
  "home",
  "about",
  "technologies",
  "projects",
  "build",
  "contact",
] as const;

const KIND_COLOR: Record<LogKind, string> = {
  scroll: "text-sky-300",
  cursor: "text-fuchsia-300",
  gate: "text-amber-300",
  bg: "text-cyan-300",
  cmd: "text-primary",
  sys: "text-slate-300",
};

const MAX_LOG = 9;
const MAX_HISTORY = 48;

// Condensed from the real files in this repo — not illustrative pseudocode.
const CODE: Record<Tab, string> = {
  overview: `// app/page.tsx — one scroll listener drives the page
const onScroll = () => {
  updateActive();            // chapter + ambient glow
  if (!snapping) scheduleSnap();
};
container.addEventListener("scroll", onScroll, {
  passive: true,
});

// components/BehindTheBuild.tsx — this panel reads the
// same container, cursor, chapter and event bus live.`,
  scroll: `// app/page.tsx — smooth scroll on a custom wrapper
const lenis = new Lenis({
  wrapper: container,
  content: container.firstElementChild as HTMLElement,
  lerp: 0.09,
  smoothWheel: true,
});

const raf = (time: number) => {
  lenis.raf(time);
  rafId = requestAnimationFrame(raf);
};
rafId = requestAnimationFrame(raf);`,
  cursor: `// components/CustomCursor.tsx — eased ring + label
const loop = () => {
  rx += (mx - rx) * 0.16;
  ry += (my - ry) * 0.16;

  const interactive = targetEl instanceof Element &&
    Boolean(targetEl.closest(
      "a, button, [data-cursor-label]"
    ));
  rs += ((interactive ? 1.8 : 1) - rs) * 0.22;

  const label = targetEl.closest<HTMLElement>(
    "[data-cursor-label]"
  )?.getAttribute("data-cursor-label") ?? "";

  if (running) raf = requestAnimationFrame(loop);
};`,
  gate: `// components/TechIntroGate.tsx — scroll-driven flip
const { scrollYProgress } = useScroll({
  container: containerRef,
  target: gateRef,
  offset: ["start start", "end end"],
});

const rotateY = useTransform(
  scrollYProgress, [0.42, 0.72], [0, 180]
);

useMotionValueEvent(scrollYProgress, "change", (p) => {
  setSheetBlocking(p < 0.7);
  setSheetGone(p >= 0.82);
  setFaceFlipped(p >= 0.57);
});`,
  shader: `// components/HeroField.tsx + ShaderField.tsx
const ShaderField = dynamic(
  () => import("./ShaderField"),
  { ssr: false, loading: () => null }
);

<Canvas
  frameloop={paused ? "never" : "always"}
  dpr={[1, 1.5]}
  gl={{ alpha: true, antialias: false }}
>
  <Field paused={paused} />
</Canvas>

// paused when #home is offscreen or the tab is hidden`,
  terminal: `// app/page.tsx — one intentional command surface
const goTo = useCallback((id: string) => {
  setPaletteOpen(false);
  scrollToSection(id);
}, [scrollToSection]);

// this terminal calls the same goTo(), opens the real
// palette, and drives the same easter-egg event bus.`,
};

const CODE_FILE: Record<Tab, string> = {
  overview: "the wiring",
  scroll: "app/page.tsx",
  cursor: "components/CustomCursor.tsx",
  gate: "components/TechIntroGate.tsx",
  shader: "components/HeroField.tsx",
  terminal: "app/page.tsx",
};

const TOKEN_RE =
  /(\/\/[^\n]*)|(`[^`]*`|"[^"]*"|'[^']*')|\b(const|let|new|return|if|else|function|type|as|import|from|window|document|requestAnimationFrame|cancelAnimationFrame|useEffect|useCallback|useScroll|useMotionValueEvent|useTransform|dynamic|true|false|null|number|string|HTMLElement|Element)\b|\b(\d+(?:\.\d+)?)\b/g;

function HighlightedLine({ line }: { line: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of line.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > cursor) parts.push(line.slice(cursor, start));
    const tone = match[1]
      ? "text-slate-600 italic"
      : match[2]
        ? "text-emerald-300"
        : match[3]
          ? "text-fuchsia-300"
          : "text-amber-300";
    parts.push(
      <span key={start} className={tone}>
        {match[0]}
      </span>,
    );
    cursor = start + match[0].length;
  }
  if (cursor < line.length) parts.push(line.slice(cursor));
  return <>{parts}</>;
}

function Vital({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-lg border border-white/10 bg-white/[0.02] px-2.5 py-2">
      <span className="block truncate font-mono text-[8px] uppercase tracking-widest text-slate-600">
        {label}
      </span>
      <span
        className={`mt-1 block truncate font-mono text-xs font-bold ${accent ? "text-primary" : "text-slate-200"}`}
      >
        {value}
      </span>
      {sub && (
        <span className="mt-0.5 block truncate font-mono text-[8px] text-slate-600">
          {sub}
        </span>
      )}
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(80, ...values);
  const points = values
    .map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${38 - (v / max) * 34}`)
    .join(" ");

  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="h-14 w-full"
    >
      <defs>
        <linearGradient id="cr-spark" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#a3e635" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#a3e635" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={`0,40 ${points} 100,40`} fill="url(#cr-spark)" />
      <polyline
        points={points}
        fill="none"
        stroke="#a3e635"
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const MAP_NODES = [
  { id: "home", label: "HOME", x: 50, y: 12 },
  { id: "about", label: "ABOUT", x: 85, y: 31 },
  { id: "technologies", label: "TECH", x: 85, y: 69 },
  { id: "projects", label: "PROJECTS", x: 50, y: 88 },
  { id: "build", label: "BUILD", x: 15, y: 69 },
  { id: "contact", label: "CONTACT", x: 15, y: 31 },
] as const;

const MAP_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 0],
  [0, 3],
  [1, 4],
  [2, 5],
];

function SystemMap({ activeId }: { activeId: string }) {
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      {MAP_EDGES.map(([a, b]) => {
        const from = MAP_NODES[a];
        const to = MAP_NODES[b];
        const hot = from.id === activeId || to.id === activeId;
        return (
          <line
            key={`${a}-${b}`}
            x1={from.x}
            y1={from.y}
            x2={to.x}
            y2={to.y}
            stroke={hot ? "#a3e635" : "#334155"}
            strokeOpacity={hot ? 0.75 : 0.45}
            strokeWidth={hot ? 1.4 : 0.8}
            vectorEffect="non-scaling-stroke"
            className="cr-edge"
          />
        );
      })}
      {MAP_NODES.map((node) => {
        const active = node.id === activeId;
        return (
          <g key={node.id}>
            {active && (
              <circle
                cx={node.x}
                cy={node.y}
                r="7"
                fill="none"
                stroke="#a3e635"
                strokeOpacity="0.4"
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
                className="cr-pulse"
              />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={active ? 3 : 2.2}
              fill={active ? "#a3e635" : "#0b0f06"}
              stroke={active ? "#bef264" : "#64748b"}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <text
              x={node.x}
              y={node.y + (node.y < 50 ? -6 : 8)}
              textAnchor="middle"
              className="fill-slate-500 font-mono"
              style={{ fontSize: 4.2, letterSpacing: 0.6 }}
            >
              {node.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Radar({ nx, ny }: { nx: number; ny: number }) {
  const bx = 50 + ((nx - 50) / 50) * 40;
  const by = 50 + ((ny - 50) / 50) * 40;

  return (
    <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
      {[16, 30, 44].map((r) => (
        <circle
          key={r}
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#334155"
          strokeOpacity="0.55"
          strokeWidth="0.7"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      <line x1="50" y1="6" x2="50" y2="94" stroke="#334155" strokeOpacity="0.35" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      <line x1="6" y1="50" x2="94" y2="50" stroke="#334155" strokeOpacity="0.35" strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      <g className="cr-sweep">
        <path d="M50 50 L50 6 A44 44 0 0 1 81 19 Z" fill="#a3e635" fillOpacity="0.09" />
        <line x1="50" y1="50" x2="50" y2="6" stroke="#a3e635" strokeOpacity="0.65" strokeWidth="0.8" vectorEffect="non-scaling-stroke" />
      </g>
      <circle cx={bx} cy={by} r="3" fill="#a3e635" fillOpacity="0.18" />
      <circle cx={bx} cy={by} r="1.4" fill="#bef264" />
    </svg>
  );
}

function Terminal({
  lines,
  value,
  onChange,
  onSubmit,
}: {
  lines: TerminalLine[];
  value: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [lines.length]);

  return (
    <div className="flex h-full min-h-[19rem] flex-col">
      <div className="no-scrollbar flex-1 space-y-1 overflow-y-auto rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-[10px] leading-relaxed">
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === "in"
                ? "text-primary"
                : line.kind === "err"
                  ? "text-rose-300"
                  : "text-slate-300"
            }
          >
            {line.text}
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={onSubmit} className="mt-3 flex items-center gap-2">
        <span aria-hidden="true" className="font-mono text-sm text-primary">
          ›
        </span>
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="type help"
          aria-label="Control room command"
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 rounded-md border border-white/10 bg-black/40 px-2.5 py-2 font-mono text-[11px] text-slate-200 outline-none placeholder:text-slate-700 focus:border-primary/50"
        />
        <button
          type="submit"
          data-cursor-label="RUN"
          className="shrink-0 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-2 font-mono text-[9px] uppercase tracking-widest text-primary transition-colors hover:bg-primary/20"
        >
          run
        </button>
      </form>
    </div>
  );
}

function subscribeDpr(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function getDpr() {
  return typeof window === "undefined" ? 1 : Math.min(window.devicePixelRatio || 1, 3);
}

function subscribeEggs(cb: () => void) {
  const handler = () => cb();
  window.addEventListener("afraz:easter-toggle", handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener("afraz:easter-toggle", handler);
    window.removeEventListener("storage", handler);
  };
}

function getEggs() {
  try {
    return localStorage.getItem("afraz:easter-eggs") !== "off";
  } catch {
    return true;
  }
}

export default function BehindTheBuild({
  containerRef,
  activeId,
  onNavigate,
  onOpenPalette,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
  activeId: string;
  onNavigate: (id: string) => void;
  onOpenPalette?: () => void;
}) {
  const reduced = useReducedMotion();
  const dpr = useSyncExternalStore(subscribeDpr, getDpr, () => 1);
  const eggs = useSyncExternalStore(subscribeEggs, getEggs, () => true);

  const [tab, setTab] = useState<Tab>("overview");
  const [scroll, setScroll] = useState({ top: 0, pct: 0, velocity: 0 });
  const [history, setHistory] = useState<number[]>(() =>
    Array.from({ length: MAX_HISTORY }, () => 0),
  );
  const [pointer, setPointer] = useState({
    x: 0,
    y: 0,
    nx: 50,
    ny: 50,
    label: "—",
    speed: 0,
  });
  const [fps, setFps] = useState(0);
  const [background, setBackground] = useState<{
    mode: BackgroundMode;
    paused: boolean;
  }>({ mode: "fallback", paused: false });
  const [log, setLog] = useState<LogEntry[]>([
    { id: 0, kind: "sys", text: "control room online", time: "--:--:--" },
  ]);
  const [copied, setCopied] = useState(false);
  const [command, setCommand] = useState("");
  const [terminal, setTerminal] = useState<TerminalLine[]>([
    { id: 0, kind: "out", text: "control room v2 · type help for commands" },
  ]);

  const seq = useRef(0);
  const termSeq = useRef(0);
  const activeRef = useRef(activeId);
  const lastChapter = useRef("");
  const scrollRef = useRef({ top: 0, time: 0, at: 0 });
  const velocityRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, time: 0 });
  const copyTimer = useRef(0);

  useEffect(() => {
    activeRef.current = activeId;
  }, [activeId]);

  const pushLog = useCallback((kind: LogKind, text: string) => {
    // Capture the id before queueing the update: batched updaters would all
    // otherwise read the same final ref value and produce duplicate keys.
    const id = ++seq.current;
    const time = new Date().toLocaleTimeString("en-GB", { hour12: false });
    setLog((prev) => [{ id, kind, text, time }, ...prev].slice(0, MAX_LOG));
  }, []);

  // Real telemetry: the actual Lenis scroll container.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let frame = 0;
    let lastBucket = -1;
    const now = performance.now();
    scrollRef.current = { top: container.scrollTop, time: now, at: now };

    const measure = () => {
      frame = 0;
      const time = performance.now();
      const top = container.scrollTop;
      const dt = Math.max(16, time - scrollRef.current.time);
      const velocity = Math.round(
        (Math.abs(top - scrollRef.current.top) / dt) * 1000,
      );
      scrollRef.current = { top, time, at: time };
      velocityRef.current = velocity;

      const max = Math.max(1, container.scrollHeight - container.clientHeight);
      const pct = Math.round((top / max) * 100);
      setScroll({ top: Math.round(top), pct, velocity });
      setHistory((prev) => [...prev.slice(1), velocity]);

      const chapter = activeRef.current;
      if (chapter !== lastChapter.current) {
        if (lastChapter.current !== "") pushLog("gate", `chapter=${chapter}`);
        lastChapter.current = chapter;
      }

      const bucket = Math.floor(pct / 5) * 5;
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        pushLog("scroll", `${chapter} · ${bucket}%`);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    container.addEventListener("scroll", onScroll, { passive: true });
    frame = requestAnimationFrame(measure);
    return () => {
      container.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [containerRef, pushLog]);

  // Real frame rate + idle velocity decay.
  useEffect(() => {
    let raf = 0;
    let frames = 0;
    let last = performance.now();

    const tick = (time: number) => {
      frames += 1;
      if (time - last >= 500) {
        setFps(Math.round((frames * 1000) / (time - last)));
        frames = 0;
        last = time;
      }
      if (time - scrollRef.current.at > 180 && velocityRef.current !== 0) {
        velocityRef.current = 0;
        setScroll((prev) => ({ ...prev, velocity: 0 }));
        setHistory((prev) => [...prev.slice(1), 0]);
      }
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Real telemetry: the actual cursor and its real data-cursor-label target.
  useEffect(() => {
    if (window.matchMedia("(pointer: coarse)").matches) return;
    let frame = 0;
    let lastLabel = "";
    pointerRef.current = { x: 0, y: 0, time: performance.now() };

    const onMove = (e: PointerEvent) => {
      const x = e.clientX;
      const y = e.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const time = performance.now();
        const dt = Math.max(16, time - pointerRef.current.time);
        const distance = Math.hypot(
          x - pointerRef.current.x,
          y - pointerRef.current.y,
        );
        pointerRef.current = { x, y, time };

        const target = e.target;
        const labelEl =
          target instanceof Element
            ? target.closest<HTMLElement>("[data-cursor-label]")
            : null;
        const label = labelEl?.getAttribute("data-cursor-label")?.trim() ?? "";

        setPointer({
          x: Math.round(x),
          y: Math.round(y),
          nx: Math.min(100, Math.max(0, (x / Math.max(1, window.innerWidth)) * 100)),
          ny: Math.min(100, Math.max(0, (y / Math.max(1, window.innerHeight)) * 100)),
          label: label || "—",
          speed: Math.round((distance / dt) * 1000),
        });

        if (label && label !== lastLabel) {
          lastLabel = label;
          pushLog("cursor", label);
        } else if (!label) {
          lastLabel = "";
        }
      });
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [pushLog]);

  // Real events from the hero field, command bus and easter-egg bus.
  useEffect(() => {
    const onBgMode = (event: Event) => {
      const { mode } = (event as CustomEvent<{ mode: BackgroundMode }>).detail;
      setBackground((prev) => ({ ...prev, mode }));
      pushLog("bg", `field=${mode}`);
    };
    const onBgVisibility = (event: Event) => {
      const { paused } = (event as CustomEvent<{ paused: boolean }>).detail;
      setBackground((prev) => ({ ...prev, paused }));
    };
    const onCommand = (event: Event) => {
      const { label } = (event as CustomEvent<{ label: string }>).detail;
      pushLog("cmd", label);
    };
    const onEggs = (event: Event) => {
      const { enabled } = (event as CustomEvent<{ enabled: boolean }>).detail;
      pushLog("sys", enabled ? "easter eggs armed" : "easter eggs off");
    };

    window.addEventListener("afraz:background-mode", onBgMode);
    window.addEventListener("afraz:background-visibility", onBgVisibility);
    window.addEventListener("afraz:command-run", onCommand);
    window.addEventListener("afraz:easter-toggle", onEggs);
    return () => {
      window.removeEventListener("afraz:background-mode", onBgMode);
      window.removeEventListener("afraz:background-visibility", onBgVisibility);
      window.removeEventListener("afraz:command-run", onCommand);
      window.removeEventListener("afraz:easter-toggle", onEggs);
    };
  }, [pushLog]);

  useEffect(
    () => () => window.clearTimeout(copyTimer.current),
    [],
  );

  const onTabKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const index = TABS.findIndex((item) => item.id === tab);
    const next =
      e.key === "ArrowRight"
        ? (index + 1) % TABS.length
        : (index - 1 + TABS.length) % TABS.length;
    setTab(TABS[next].id);
    e.currentTarget
      .querySelectorAll<HTMLButtonElement>('[role="tab"]')
      [next]?.focus();
  };

  const copyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(CODE[tab]);
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }, [tab]);

  const runTerminalCommand = useCallback(
    (raw: string) => {
      const input = raw.trim();
      if (!input) return;
      const [name, ...args] = input.toLowerCase().split(/\s+/);
      // Each line owns a fresh id at append time, including async clipboard
      // results, so replaying a stale array can never duplicate a key.
      const add = (kind: TerminalLine["kind"], text: string) => {
        const id = ++termSeq.current;
        setTerminal((prev) => [...prev, { id, kind, text }].slice(-40));
      };
      add("in", `> ${input}`);

      switch (name) {
        case "help":
          add("out", "goto <chapter> · chapter · background · palette · eggs · copy email · clear");
          break;
        case "goto": {
          const id = args[0] ?? "";
          if ((CHAPTERS as readonly string[]).includes(id)) {
            onNavigate(id);
            add("out", `navigating → ${id}`);
          } else {
            add("err", `unknown chapter: ${id || "(none)"}`);
          }
          break;
        }
        case "chapter":
          add("out", activeRef.current.toUpperCase());
          break;
        case "background":
          add("out", `${background.mode} · ${background.paused ? "paused" : "running"} · ${dpr}× DPR · fps ${fps}`);
          break;
        case "palette":
          onOpenPalette?.();
          add("out", "opening command palette");
          break;
        case "eggs": {
          const next = !eggs;
          try {
            localStorage.setItem("afraz:easter-eggs", next ? "on" : "off");
          } catch {
            // session-only
          }
          window.dispatchEvent(
            new CustomEvent("afraz:easter-toggle", { detail: { enabled: next } }),
          );
          add("out", `easter eggs ${next ? "armed" : "off"}`);
          break;
        }
        case "copy":
          if (args.join(" ") === "email") {
            void navigator.clipboard
              ?.writeText(site.socials.email)
              .then(() => add("out", "email copied to clipboard"))
              .catch(() => add("err", "clipboard unavailable"));
          } else {
            add("err", "usage: copy email");
          }
          break;
        case "clear":
          setTerminal([]);
          setCommand("");
          return;
        default:
          add("err", `unknown command: ${name} · type help`);
      }

      setCommand("");
      pushLog("cmd", input);
    },
    [background, dpr, eggs, fps, onNavigate, onOpenPalette, pushLog],
  );

  const onTerminalSubmit = (event: FormEvent) => {
    event.preventDefault();
    runTerminalCommand(command);
  };

  const demo: Record<Tab, ReactNode> = {
    overview: (
      <div className="flex h-full flex-col gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            live system topology
          </p>
          <div className="mt-2 h-48 sm:h-56">
            <SystemMap activeId={activeId} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Vital label="engine" value="LENIS" sub="lerp 0.09" accent />
          <Vital label="field" value={background.mode.toUpperCase()} sub={background.paused ? "paused" : "running"} />
        </div>
      </div>
    ),
    scroll: (
      <div className="flex h-full flex-col justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            container scroll velocity
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-4xl font-bold text-primary">
              {String(scroll.pct).padStart(2, "0")}%
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              {scroll.velocity} px/s
            </span>
          </div>
        </div>
        <div className="rounded-lg border border-white/10 bg-black/30 p-2">
          <Sparkline values={history} />
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/5">
          <div
            className="h-full rounded-full bg-primary shadow-[0_0_12px_#a3e635]"
            style={{ width: `${scroll.pct}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Vital label="scrollTop" value={`${scroll.top}px`} />
          <Vital label="chapter" value={activeId.toUpperCase()} accent />
          <Vital label="fps" value={String(fps)} sub="rAF measured" />
        </div>
      </div>
    ),
    cursor: (
      <div className="flex h-full flex-col justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            pointer radar
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold text-primary">
              {pointer.x}, {pointer.y}
            </span>
            <span className="font-mono text-[10px] text-slate-500">
              {pointer.speed} px/s
            </span>
          </div>
        </div>
        <div className="mx-auto h-48 w-48 max-w-full">
          <Radar nx={pointer.nx} ny={pointer.ny} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Vital label="label" value={pointer.label} accent />
          <Vital label="trail" value="12 nodes" />
          <Vital label="ease" value="0.16" />
        </div>
      </div>
    ),
    gate: (
      <div className="flex h-full flex-col justify-between gap-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            chapter map · live
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {CHAPTERS.map((name, i) => (
              <span
                key={name}
                className={`rounded border px-2 py-1 font-mono text-[9px] tracking-wider transition-colors ${
                  activeId === name
                    ? "border-primary/50 bg-primary/15 text-primary"
                    : "border-white/10 text-slate-600"
                }`}
              >
                {String(i + 1).padStart(2, "0")} {name.toUpperCase()}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Vital label="gate" value="330vh" />
          <Vital label="flip" value="0.42→0.72" />
          <Vital label="navbar" value={activeId === "technologies" ? "hidden" : "visible"} />
        </div>
        <button
          type="button"
          onClick={() => onNavigate("technologies")}
          data-cursor-label="GO"
          className="w-full rounded-lg border border-primary/30 bg-primary/[0.06] px-3 py-2.5 font-mono text-[10px] uppercase tracking-[0.2em] text-primary transition-colors hover:bg-primary/[0.14]"
        >
          Jump to the gate ↗
        </button>
      </div>
    ),
    shader: (
      <div className="flex h-full flex-col justify-between gap-5">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-slate-500">
            hero field · lazy webgl
          </p>
          <div className="cr-shader-preview relative mt-3 h-40 overflow-hidden rounded-lg border border-white/10">
            <div className="absolute inset-0 grid grid-cols-6 grid-rows-4 opacity-25">
              {Array.from({ length: 24 }).map((_, i) => (
                <span key={i} className="border border-white/10" />
              ))}
            </div>
            <div className="absolute inset-0 flex items-center justify-center font-mono text-[10px] uppercase tracking-[0.25em] text-white/70">
              {background.mode === "webgl" ? "shader active" : "2d fallback"}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Vital label="mode" value={background.mode.toUpperCase()} accent />
          <Vital label="frameloop" value={background.paused ? "NEVER" : "ALWAYS"} />
          <Vital label="dpr cap" value="1.5" sub={`device ${dpr}`} />
        </div>
      </div>
    ),
    terminal: <Terminal lines={terminal} value={command} onChange={setCommand} onSubmit={onTerminalSubmit} />,
  };

  return (
    <section id="build" className="relative border-y border-white/5 bg-black/20">
      <div className="mx-auto max-w-6xl px-6 py-12 sm:py-20">
        <SectionHeading
          index="05"
          label="Under the hood"
          title="The"
          highlight="Control Room"
        />

        <Reveal>
          <p className="mx-auto max-w-2xl text-center text-base leading-relaxed text-slate-400 sm:text-lg">
            The site is the demo. This panel reads the same scroll container, pointer, chapter state
            and event bus that power the page — then lets you drive it back.
          </p>
        </Reveal>

        <Reveal delay={0.1}>
          <div className="mt-10 overflow-hidden rounded-2xl border border-white/10 bg-[#070b04]/90 shadow-[0_30px_90px_rgba(0,0,0,0.55)]">
            {/* window chrome */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-red-400/60" />
                <span className="h-2 w-2 rounded-full bg-yellow-400/60" />
                <span className="h-2 w-2 rounded-full bg-emerald-400/60" />
              </div>
              <span className="truncate font-mono text-[10px] tracking-widest text-slate-600">
                afraz://system/control-room
              </span>
              <span className="flex shrink-0 items-center gap-1.5 font-mono text-[9px] uppercase tracking-widest text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_8px_#a3e635]" />
                live
              </span>
            </div>

            {/* always-on vitals */}
            <div className="grid grid-cols-2 gap-2 border-b border-white/10 p-3 sm:grid-cols-3 lg:grid-cols-6">
              <Vital label="fps" value={String(fps)} accent />
              <Vital label="scroll" value={`${scroll.pct}%`} sub={`${scroll.velocity} px/s`} />
              <Vital label="pointer" value={`${pointer.x},${pointer.y}`} sub={pointer.label} />
              <Vital label="chapter" value={activeId.toUpperCase()} />
              <Vital label="field" value={background.mode.toUpperCase()} sub={background.paused ? "paused" : "running"} />
              <Vital label="dpr" value={`${dpr}×`} sub={reduced ? "reduced" : "full motion"} />
            </div>

            {/* tabs */}
            <div
              role="tablist"
              aria-label="Control room views"
              onKeyDown={onTabKeyDown}
              className="no-scrollbar flex overflow-x-auto border-b border-white/10 px-2"
            >
              {TABS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  id={`cr-tab-${item.id}`}
                  aria-selected={tab === item.id}
                  aria-controls={`cr-panel-${item.id}`}
                  tabIndex={tab === item.id ? 0 : -1}
                  onClick={() => setTab(item.id)}
                  data-cursor-label="VIEW"
                  className={`shrink-0 border-b-2 px-3 py-3 font-mono text-[10px] uppercase tracking-[0.18em] transition-colors sm:px-4 ${
                    tab === item.id
                      ? "border-primary text-primary"
                      : "border-transparent text-slate-600 hover:text-slate-300"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* panel */}
            <div
              role="tabpanel"
              id={`cr-panel-${tab}`}
              aria-labelledby={`cr-tab-${tab}`}
              className="grid md:grid-cols-2"
            >
              <div className="min-h-[20rem] border-b border-white/10 p-5 sm:p-6 md:border-b-0 md:border-r">
                {demo[tab]}
              </div>
              <div className="flex min-h-[20rem] flex-col p-5 sm:p-6">
                <div className="mb-3 flex items-center justify-between gap-3">
                  <span className="truncate font-mono text-[10px] uppercase tracking-[0.18em] text-slate-500">
                    {CODE_FILE[tab]}
                  </span>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8px] text-slate-600">
                      TS
                    </span>
                    <button
                      type="button"
                      onClick={copyCode}
                      data-cursor-label="COPY"
                      className="rounded border border-white/10 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-wider text-slate-500 transition-colors hover:border-primary/40 hover:text-primary"
                    >
                      {copied ? "copied" : "copy"}
                    </button>
                  </div>
                </div>
                <div className="no-scrollbar flex-1 overflow-x-auto rounded-lg border border-white/10 bg-black/40 p-3">
                  <pre className="min-w-max font-mono text-[10px] leading-[1.75] sm:text-[11px]">
                    <code>
                      {CODE[tab].split("\n").map((line, i) => (
                        <span key={i} className="block whitespace-pre">
                          <span className="mr-3 inline-block w-5 select-none text-right text-slate-700">
                            {i + 1}
                          </span>
                          <HighlightedLine line={line} />
                        </span>
                      ))}
                    </code>
                  </pre>
                </div>

                {/* real event stream */}
                <div className="mt-3 rounded-lg border border-white/10 bg-black/30 p-2.5">
                  <div className="mb-1.5 flex items-center justify-between font-mono text-[8px] uppercase tracking-widest text-slate-600">
                    <span>event bus</span>
                    <span className="text-primary">{log.length} buffered</span>
                  </div>
                  <div className="no-scrollbar max-h-20 space-y-0.5 overflow-y-auto font-mono text-[9px]">
                    {log.slice(0, 4).map((entry) => (
                      <div key={entry.id} className="flex gap-2">
                        <span className="text-slate-700">{entry.time}</span>
                        <span className={KIND_COLOR[entry.kind]}>[{entry.kind}]</span>
                        <span className="min-w-0 truncate text-slate-400">{entry.text}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* status bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.12em] text-slate-600 sm:px-6">
              <span>
                {CHAPTERS.length} chapters · {dpr}× DPR · {background.mode} field · {reduced ? "reduced motion" : "full motion"}
              </span>
              <span>next.js · three · framer motion · lenis</span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
