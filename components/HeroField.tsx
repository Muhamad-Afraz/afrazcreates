"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import ParticleBackground from "./ParticleBackground";

const ShaderField = dynamic(() => import("./ShaderField"), {
  ssr: false,
  loading: () => null,
});

type Mode = "fallback" | "webgl";

type NavigatorWithMemory = Navigator & { deviceMemory?: number };

function supportsWebGL() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      canvas.getContext("webgl2") ||
        canvas.getContext("webgl") ||
        canvas.getContext("experimental-webgl"),
    );
  } catch {
    return false;
  }
}

function isLowEndDevice() {
  const nav = navigator as NavigatorWithMemory;
  return (
    (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) ||
    (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2)
  );
}

export default function HeroField() {
  const [mode, setMode] = useState<Mode>("fallback");
  const [heroVisible, setHeroVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(true);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const evaluate = () => {
      if (motionQuery.matches || isLowEndDevice() || !supportsWebGL()) {
        setMode("fallback");
      } else {
        setMode("webgl");
      }
    };

    evaluate();
    motionQuery.addEventListener("change", evaluate);
    return () => motionQuery.removeEventListener("change", evaluate);
  }, []);

  useEffect(() => {
    let observer: IntersectionObserver | null = null;
    let raf = 0;
    let attempts = 0;

    const attach = () => {
      const hero = document.getElementById("home");
      if (!hero) {
        if (attempts++ < 120) raf = requestAnimationFrame(attach);
        return;
      }
      observer = new IntersectionObserver(
        ([entry]) => setHeroVisible(entry.isIntersecting),
        { threshold: 0 },
      );
      observer.observe(hero);
    };

    attach();

    const onVisibility = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const paused = !heroVisible || !pageVisible;

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("afraz:background-mode", { detail: { mode } }),
    );
  }, [mode]);

  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("afraz:background-visibility", {
        detail: { paused },
      }),
    );
  }, [paused]);

  return (
    <div className="pointer-events-none fixed inset-0 z-0" aria-hidden="true">
      {mode === "webgl" ? (
        <ShaderField paused={paused} />
      ) : (
        <ParticleBackground paused={paused} />
      )}
    </div>
  );
}
