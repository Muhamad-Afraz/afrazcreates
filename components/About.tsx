"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "framer-motion";
import SectionHeading from "./ui/SectionHeading";
import { site } from "@/data/site";

type Stat = { value: number; suffix: string; label: string };
type TypeSegment = { text: string; className?: string };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - Math.pow(1 - value, 3);

const localProgress = (progress: number, start: number, end: number) =>
  clamp01((progress - start) / (end - start));

const BIO_WINDOWS = [
  { start: 0.36, end: 0.5 },
  { start: 0.5, end: 0.62 },
  { start: 0.62, end: 0.72 },
] as const;

function StatFace({ stat }: { stat: Stat }) {
  return (
    <div className="card info-card-glow group relative flex h-full min-h-[7.5rem] flex-col items-center justify-center rounded-2xl p-5 text-center transition-all duration-300 hover:border-primary/40">
      <div className="text-3xl font-extrabold sm:text-4xl">
        <span className="gradient-text">
          {stat.value}
          {stat.suffix}
        </span>
      </div>
      <p className="mt-2 text-sm text-slate-400">{stat.label}</p>
    </div>
  );
}

function ScrollTypewriter({
  segments,
  progress,
  start,
  end,
  className = "",
  showCaret = true,
}: {
  segments: TypeSegment[];
  progress: number;
  start: number;
  end: number;
  className?: string;
  showCaret?: boolean;
}) {
  const total = segments.reduce((sum, segment) => sum + segment.text.length, 0);
  const lp = localProgress(progress, start, end);
  const count = Math.floor(easeOut(lp) * total);
  const done = lp >= 1;
  let remaining = count;

  return (
    <span className={`relative inline-block ${className}`}>
      <span aria-hidden="true">
        {segments.map((segment, i) => {
          const shown = segment.text.slice(
            0,
            Math.min(segment.text.length, remaining),
          );
          remaining = Math.max(0, remaining - shown.length);
          return (
            <span key={i} className={segment.className}>
              {shown}
            </span>
          );
        })}
      </span>
      <span className="sr-only">
        {segments.map((segment) => segment.text).join("")}
      </span>
      {showCaret && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={
            done
              ? { width: 0, marginLeft: 0, scaleX: 0 }
              : { width: 3, marginLeft: count > 0 ? 3 : 0, scaleX: 1 }
          }
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="type-caret-wrap h-[1em] w-[3px] origin-left"
        >
          <span className="type-caret block h-full w-full" />
        </motion.span>
      )}
    </span>
  );
}

function BioTerminal({ progress }: { progress: number }) {
  const scan = localProgress(progress, 0.36, 0.72);
  const revealed = site.about.filter(
    (_, i) => progress >= BIO_WINDOWS[i].start,
  ).length;

  return (
    <div className="about-cine-bio bio-screen relative flex h-full min-h-[16rem] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#040802] p-4 shadow-[0_20px_70px_rgba(0,0,0,0.4)] sm:p-5">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-20">
        <div
          className="absolute inset-x-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent"
          style={{
            top: `${scan * 100}%`,
            opacity: scan > 0 && scan < 1 ? 0.7 : 0,
            boxShadow: "0 0 18px rgba(163,230,53,0.5)",
          }}
        />
      </div>

      <div className="mb-3 flex items-center justify-between gap-3 font-mono text-[9px] uppercase tracking-[0.22em] text-slate-500 sm:text-[10px]">
        <span className="flex min-w-0 items-center gap-2">
          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-primary shadow-[0_0_8px_#a3e635]" />
          <span className="truncate">
            bio.decode · {revealed}/{site.about.length} packets
          </span>
        </span>
        <span className="shrink-0 text-primary">
          {String(Math.round(scan * 100)).padStart(3, "0")}%
        </span>
      </div>

      <div className="flex-1 space-y-3 font-mono text-[11px] leading-relaxed text-slate-300 sm:text-xs">
        {site.about.map((paragraph, i) => {
          const { start, end } = BIO_WINDOWS[i];
          return (
            <div key={i} className="flex gap-3">
              <span className="shrink-0 select-none text-slate-700">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p className="min-w-0">
                <span className="text-primary">› </span>
                <ScrollTypewriter
                  segments={[{ text: paragraph }]}
                  progress={progress}
                  start={start}
                  end={end}
                  showCaret={progress >= start && progress < end}
                />
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2 font-mono text-[8px] uppercase tracking-[0.2em] text-slate-600 sm:text-[9px]">
        <span>source · data/site.ts</span>
        <span>utf-8 · scroll-fed</span>
      </div>
    </div>
  );
}

function FlyCard({
  stat,
  index,
  progress,
}: {
  stat: Stat;
  index: number;
  progress: number;
}) {
  const fromRight = index < 2;
  const dir = fromRight ? 1 : -1;
  const start = 0.52 + (index % 2) * 0.03;
  const lp = easeOut(localProgress(progress, start, start + 0.2));

  const arc = Math.sin(lp * Math.PI);
  const x = (1 - lp) * dir * 420 + arc * dir * 36;
  const y = (1 - lp) * -90 + Math.sin(lp * Math.PI * 2) * 16;
  const rotate = (1 - lp) * dir * 16 + arc * dir * 5;
  const scale = 0.82 + lp * 0.18 + arc * 0.05;
  const landed = progress >= start + 0.21;

  return (
    <div
      className={`about-cine-card ${landed ? "cine-click" : ""}`}
      style={{
        opacity: lp,
        transform: `translate3d(${x}px, ${y}px, 0) rotate(${rotate}deg) scale(${scale})`,
        willChange: "transform, opacity",
      }}
    >
      <StatFace stat={stat} />
    </div>
  );
}

function StaticAbout() {
  return (
    <section id="about" className="mx-auto max-w-6xl px-6 py-12 sm:py-16">
      <SectionHeading index="02" label="Who I am" title="About" highlight="Me" />

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <div className="card h-full rounded-2xl p-6 sm:p-8">
          <div className="space-y-4 leading-relaxed text-slate-300">
            {site.about.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {site.stats.map((stat) => (
            <StatFace key={stat.label} stat={stat} />
          ))}
        </div>
      </div>
    </section>
  );
}

export default function About({
  containerRef,
}: {
  containerRef: RefObject<HTMLDivElement | null>;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const wasCinematic = useRef(false);
  const enterTimer = useRef(0);
  const reduced = useReducedMotion();
  const [progress, setProgress] = useState(0);

  const { scrollYProgress } = useScroll({
    container: containerRef,
    target: sectionRef,
    offset: ["start start", "end end"],
  });

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    setProgress(Math.round(p * 200) / 200);
    if (reduced) return;

    const cinematic = p > 0.005 && p < 0.965;
    const root = document.documentElement;

    if (cinematic) {
      root.classList.remove("about-ui-enter");
      window.clearTimeout(enterTimer.current);
    } else if (wasCinematic.current) {
      root.classList.add("about-ui-enter");
      window.clearTimeout(enterTimer.current);
      enterTimer.current = window.setTimeout(() => {
        root.classList.remove("about-ui-enter");
      }, 500);
    }

    root.classList.toggle("about-cinematic", cinematic);
    wasCinematic.current = cinematic;
  });

  useEffect(
    () => () => {
      document.documentElement.classList.remove(
        "about-cinematic",
        "about-ui-enter",
      );
      window.clearTimeout(enterTimer.current);
    },
    [],
  );

  if (reduced) return <StaticAbout />;

  return (
    <section id="about" ref={sectionRef} className="relative h-[320vh]">
      <div className="about-cine-stage sticky top-0 flex h-dvh items-center overflow-hidden px-6 py-16 sm:py-20">
        <div className="about-cine-inner mx-auto w-full max-w-6xl">
          <header className="about-cine-header mb-6 sm:mb-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-secondary sm:text-xs">
              <ScrollTypewriter
                segments={[{ text: "02 · who I am" }]}
                progress={progress}
                start={0.03}
                end={0.17}
              />
            </p>
            <h2 className="about-cine-title mt-3 text-3xl font-extrabold sm:text-5xl">
              <ScrollTypewriter
                segments={[
                  { text: "About " },
                  { text: "Me", className: "gradient-text" },
                ]}
                progress={progress}
                start={0.14}
                end={0.32}
              />
            </h2>
          </header>

          <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
            <BioTerminal progress={progress} />

            <div className="grid grid-cols-2 gap-4">
              {site.stats.map((stat, i) => (
                <FlyCard
                  key={stat.label}
                  stat={stat}
                  index={i}
                  progress={progress}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
