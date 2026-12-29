import type { ProjectPreviewVariant } from "@/data/site";
import { hexAlpha } from "../technologies/icons";

const LABELS: Record<ProjectPreviewVariant, string> = {
  portfolio: "afraz.dev",
  cafe: "housecoffee.app",
  event: "nexus2027.io",
  storefront: "riafstores.com",
  civic: "potholefix.app",
};

function Line({
  width = "w-full",
  color = "bg-white/10",
}: {
  width?: string;
  color?: string;
}) {
  return <span className={`block h-1 rounded-full ${width} ${color}`} />;
}

function Storefront({ accent, soft, mid }: { accent: string; soft: string; mid: string }) {
  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span
          className="font-mono text-[7px] font-black tracking-[0.2em] sm:text-[8px]"
          style={{ color: accent }}
        >
          RIAF
        </span>
        <span className="flex gap-1">
          <span className="h-1 w-3 rounded-full bg-white/15" />
          <span className="h-1 w-3 rounded-full" style={{ background: mid }} />
        </span>
      </div>
      <div className="flex min-h-0 flex-1 gap-1.5">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex min-w-0 flex-1 flex-col overflow-hidden rounded border border-white/10 bg-white/[0.03]"
          >
            <span
              className="block min-h-0 flex-1"
              style={{ background: item === 0 ? soft : "rgba(255,255,255,0.035)" }}
            />
            <span className="space-y-1 p-1">
              <Line width="w-3/4" />
              <Line width="w-1/2" color="bg-white/20" />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Civic({ accent, soft, mid }: { accent: string; soft: string; mid: string }) {
  return (
    <div className="flex h-full gap-2">
      <div className="relative min-w-0 flex-1 overflow-hidden rounded border border-white/10 bg-white/[0.03]">
        <span
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.12) 1px, transparent 1px)",
            backgroundSize: "10px 10px",
          }}
        />
        <span
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-[11px] leading-none sm:text-[13px]"
          style={{ color: accent }}
        >
          ◉
        </span>
        <span
          className="absolute bottom-1 left-1 h-1 w-6 rounded-full"
          style={{ background: mid }}
        />
      </div>
      <div className="flex w-2/5 flex-col justify-center gap-1">
        <Line width="w-full" color="bg-white/20" />
        <Line width="w-4/5" />
        <span
          className="mt-0.5 w-fit rounded px-1 py-0.5 font-mono text-[6px] uppercase tracking-widest"
          style={{ backgroundColor: soft, color: accent }}
        >
          GPS
        </span>
      </div>
    </div>
  );
}

function Event({ soft, mid }: { soft: string; mid: string }) {
  return (
    <div className="flex h-full flex-col gap-1.5">
      <div className="flex min-h-0 flex-1 items-center gap-2">
        <span
          className="block h-full w-1/2 rounded"
          style={{ background: `linear-gradient(135deg, ${mid}, transparent)` }}
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <Line width="w-full" color="bg-white/20" />
          <span className="flex gap-1">
            {[0, 1, 2].map((item) => (
              <span
                key={item}
                className="h-2.5 w-2.5 rounded-full border border-white/15 sm:h-3 sm:w-3"
                style={{ backgroundColor: soft }}
              />
            ))}
          </span>
          <Line width="w-2/3" />
        </span>
      </div>
      <span
        className="w-fit rounded px-1.5 py-0.5 font-mono text-[6px] uppercase tracking-widest"
        style={{ backgroundColor: mid, color: "#050a02" }}
      >
        Register
      </span>
    </div>
  );
}

function Cafe({ accent, soft }: { accent: string; soft: string }) {
  return (
    <div className="flex h-full items-center gap-2">
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 shrink-0 sm:h-6 sm:w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.6}
        strokeLinecap="round"
        aria-hidden="true"
        style={{ color: accent }}
      >
        <path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V8Z" />
        <path d="M16 9h2a3 3 0 0 1 0 6h-2" />
        <path d="M8 3c0 1-1 2-1 3M12 3c0 1-1 2-1 3" />
      </svg>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Line width="w-4/5" color="bg-white/20" />
        <Line width="w-full" />
        <Line width="w-2/3" />
      </span>
      <span
        className="rounded px-1.5 py-0.5 font-mono text-[6px] uppercase tracking-widest"
        style={{ backgroundColor: soft, color: accent }}
      >
        Order
      </span>
    </div>
  );
}

function Portfolio({ accent, mid }: { accent: string; mid: string }) {
  return (
    <div className="flex h-full items-center gap-2">
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg font-mono text-[11px] font-black text-[#050a02] sm:h-7 sm:w-7 sm:text-xs"
        style={{ backgroundColor: accent }}
      >
        A
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <Line width="w-3/4" color="bg-white/20" />
        <span className="flex gap-1">
          <span className="h-1 w-8 rounded-full" style={{ backgroundColor: mid }} />
          <span className="h-1 w-6 rounded-full bg-white/10" />
        </span>
      </span>
    </div>
  );
}

export default function ProjectPreview({
  variant,
  accent,
}: {
  variant: ProjectPreviewVariant;
  accent: string;
}) {
  const soft = hexAlpha(accent, 0.22);
  const mid = hexAlpha(accent, 0.45);

  return (
    <div
      aria-hidden="true"
      className="pc-preview relative mb-3 flex h-14 shrink-0 flex-col overflow-hidden rounded-lg border border-white/10 bg-black/25 sm:mb-5 sm:h-[4.25rem] lg:h-20"
    >
      <div className="flex h-3.5 shrink-0 items-center gap-1 border-b border-white/10 bg-white/[0.04] px-2 sm:h-4">
        <span className="h-1 w-1 rounded-full bg-red-400/60" />
        <span className="h-1 w-1 rounded-full bg-yellow-400/60" />
        <span className="h-1 w-1 rounded-full bg-emerald-400/60" />
        <span className="ml-1 truncate font-mono text-[6px] uppercase tracking-widest text-slate-500 sm:text-[7px]">
          {LABELS[variant]}
        </span>
      </div>

      <div className="min-h-0 flex-1 px-2 py-1.5 sm:px-3 sm:py-2">
        {variant === "storefront" && <Storefront accent={accent} soft={soft} mid={mid} />}
        {variant === "civic" && <Civic accent={accent} soft={soft} mid={mid} />}
        {variant === "event" && <Event soft={soft} mid={mid} />}
        {variant === "cafe" && <Cafe accent={accent} soft={soft} />}
        {variant === "portfolio" && <Portfolio accent={accent} mid={mid} />}
      </div>

      <span className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.04] to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </div>
  );
}
