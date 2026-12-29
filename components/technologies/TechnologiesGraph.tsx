"use client";

import { useMemo, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent } from "react";
import { site, type TechCategoryId } from "@/data/site";
import { hexAlpha } from "./icons";

type Point = { x: number; y: number };
type TechNode = {
  id: string;
  name: string;
  color: string;
  category: string;
  catId: TechCategoryId;
  hub?: boolean;
};
type Edge = { from: string; to: string; color: string };

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const NODES: TechNode[] = [
  ...site.techStack.map((c) => ({
    id: `hub-${c.id}`,
    name: c.label,
    color: c.color,
    category: c.label,
    catId: c.id,
    hub: true,
  })),
  ...site.techStack.flatMap((c) =>
    c.items.map((item) => ({
      id: `${c.id}-${item.name}`,
      name: item.name,
      color: c.color,
      category: c.label,
      catId: c.id,
    })),
  ),
];

const EDGES: Edge[] = site.techStack.flatMap((c, ci) => {
  const links: Edge[] = c.items.map((item) => ({
    from: `hub-${c.id}`,
    to: `${c.id}-${item.name}`,
    color: c.color,
  }));
  const next = site.techStack[(ci + 1) % site.techStack.length];
  links.push({ from: `hub-${c.id}`, to: `hub-${next.id}`, color: "#a3e635" });
  return links;
});

function initialPositions(): Record<string, Point> {
  const pos: Record<string, Point> = {};
  const cats = site.techStack;
  cats.forEach((c, ci) => {
    const angle = ((-90 + (360 / cats.length) * ci) * Math.PI) / 180;
    const hx = 50 + Math.cos(angle) * 30;
    const hy = 50 + Math.sin(angle) * 27;
    pos[`hub-${c.id}`] = { x: hx, y: hy };
    c.items.forEach((item, ii) => {
      const spread = (ii - (c.items.length - 1) / 2) * 0.42;
      const a = angle + spread;
      const r = 13 + (ii % 2) * 3;
      pos[`${c.id}-${item.name}`] = {
        x: clamp(hx + Math.cos(a) * r * 1.25, 6, 94),
        y: clamp(hy + Math.sin(a) * r, 7, 93),
      };
    });
  });
  return pos;
}

export default function TechnologiesGraph() {
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    id: string;
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const [positions, setPositions] = useState<Record<string, Point>>(initialPositions);
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  const active = hovered ?? selected;

  const connected = useMemo(() => {
    if (!active) return new Set<string>();
    const ids = new Set<string>([active]);
    for (const edge of EDGES) {
      if (edge.from === active) ids.add(edge.to);
      if (edge.to === active) ids.add(edge.from);
    }
    return ids;
  }, [active]);

  const activeNode = NODES.find((node) => node.id === selected);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>, id: string) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const point = positions[id];
    drag.current = {
      id,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left - (point.x / 100) * rect.width,
      offsetY: e.clientY - rect.top - (point.y / 100) * rect.height,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelected(id);
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    const stage = stageRef.current;
    if (!current || !stage || current.pointerId !== e.pointerId) return;
    const rect = stage.getBoundingClientRect();
    const x = ((e.clientX - rect.left - current.offsetX) / rect.width) * 100;
    const y = ((e.clientY - rect.top - current.offsetY) / rect.height) * 100;
    setPositions((prev) => ({
      ...prev,
      [current.id]: { x: clamp(x, 5, 95), y: clamp(y, 6, 94) },
    }));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current?.pointerId === e.pointerId) drag.current = null;
  };

  const onNodeKeyDown = (e: KeyboardEvent<HTMLDivElement>, id: string) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    setSelected(id);
  };

  return (
    <section
      id="technologies"
      className="relative mx-auto flex h-svh w-full max-w-6xl flex-col justify-center overflow-hidden px-6 pb-4 pt-4"
    >
      <div className="flex shrink-0 flex-wrap items-end justify-between gap-3">
        <div className="flex select-none flex-col items-start">
          <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-300 sm:text-sm">
            Technologies <span className="text-secondary">&amp;</span>
          </span>
          <span className="gradient-text mt-1 text-3xl font-black leading-none tracking-wide sm:text-4xl">
            Graph
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-slate-500">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
          drag nodes · click to inspect
        </div>
      </div>

      <div
        ref={stageRef}
        className="relative mx-auto mt-4 min-h-0 w-full max-w-5xl flex-1 select-none overflow-hidden rounded-xl border border-white/[0.06] bg-black/20"
      >
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          {EDGES.map((edge, i) => {
            const a = positions[edge.from];
            const b = positions[edge.to];
            if (!a || !b) return null;
            const relates = active === edge.from || active === edge.to;
            return (
              <line
                key={i}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={edge.color}
                strokeOpacity={active ? (relates ? 0.8 : 0.05) : 0.2}
                strokeWidth={relates ? 1.6 : 1}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>

        {NODES.map((node) => {
          const point = positions[node.id];
          const isActive = active === node.id;
          const dimmed = Boolean(active) && !connected.has(node.id);
          return (
            <div
              key={node.id}
              role="button"
              tabIndex={0}
              aria-label={`${node.name} — ${node.category}`}
              data-cursor-label="DRAG"
              onPointerDown={(e) => onPointerDown(e, node.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onMouseEnter={() => setHovered(node.id)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(node.id)}
              onBlur={() => setHovered(null)}
              onKeyDown={(e) => onNodeKeyDown(e, node.id)}
              className={`absolute flex items-center gap-1.5 rounded-full border backdrop-blur-sm transition-[opacity,box-shadow] duration-200 ${
                node.hub ? "px-2.5 py-1.5" : "px-2 py-1"
              } ${isActive ? "shadow-[0_0_22px_rgba(163,230,53,0.25)]" : ""}`}
              style={{
                left: `${point.x}%`,
                top: `${point.y}%`,
                transform: "translate(-50%, -50%)",
                borderColor: hexAlpha(node.color, isActive ? 0.9 : 0.35),
                backgroundColor: hexAlpha(node.color, node.hub ? 0.14 : 0.07),
                color: node.color,
                opacity: dimmed ? 0.22 : 1,
                touchAction: "none",
                cursor: "grab",
                zIndex: active === node.id ? 20 : node.hub ? 10 : 5,
              }}
            >
              <span
                className={`shrink-0 rounded-full ${node.hub ? "h-2 w-2" : "h-1.5 w-1.5"}`}
                style={{ background: node.color, boxShadow: `0 0 8px ${node.color}` }}
              />
              <span
                className={`whitespace-nowrap font-mono ${node.hub ? "text-[10px] font-bold uppercase tracking-wider" : "text-[9px]"}`}
              >
                {node.name}
              </span>
            </div>
          );
        })}
      </div>

      <div className="mt-2 flex shrink-0 flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
        <span aria-live="polite" className="min-w-0 truncate tracking-wide">
          {activeNode
            ? `${activeNode.name} · ${activeNode.category} · ${EDGES.filter((e) => e.from === activeNode.id || e.to === activeNode.id).length} links`
            : `${NODES.length} nodes · ${EDGES.length} links · ${site.techStack.length} clusters`}
        </span>
        <button
          type="button"
          onClick={() => {
            setPositions(initialPositions());
            setSelected(null);
            setHovered(null);
          }}
          data-cursor-label="RESET"
          className="shrink-0 rounded-md border border-white/10 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-500 transition-colors hover:border-primary/40 hover:text-primary"
        >
          Reset layout
        </button>
      </div>
    </section>
  );
}
