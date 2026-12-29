"use client";

import { useEffect, useState } from "react";
import TechnologiesOrbit from "./technologies/TechnologiesOrbit";
import TechnologiesCompact from "./technologies/TechnologiesCompact";
import TechnologiesGraph from "./technologies/TechnologiesGraph";

type DesktopView = "orbit" | "graph";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export default function Technologies({ activeId }: { activeId: string }) {
  const isDesktop = useIsDesktop();
  const [view, setView] = useState<DesktopView>("orbit");

  if (!isDesktop) return <TechnologiesCompact />;

  return (
    <>
      {activeId === "technologies" && (
        <div
          role="group"
          aria-label="Switch technologies view"
          className="pointer-events-auto fixed bottom-5 right-5 z-30 flex items-center gap-1 rounded-lg border border-white/10 bg-bg/70 p-1 font-mono text-[10px] uppercase tracking-[0.14em] backdrop-blur-md"
        >
          {(["orbit", "graph"] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setView(option)}
              aria-pressed={view === option}
              data-cursor-label="VIEW"
              className={`rounded-md px-2.5 py-1.5 transition-colors ${
                view === option
                  ? "bg-primary/15 text-primary"
                  : "text-slate-500 hover:text-slate-200"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      )}
      {view === "orbit" ? <TechnologiesOrbit /> : <TechnologiesGraph />}
    </>
  );
}
