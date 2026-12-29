"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

type TiltValues = {
  px: MotionValue<number>;
  py: MotionValue<number>;
};

const TiltValuesContext = createContext<TiltValues | null>(null);

export function useTiltValues(): TiltValues | null {
  return useContext(TiltValuesContext);
}

function subscribeCoarsePointer(onChange: () => void) {
  const mq = window.matchMedia("(pointer: coarse)");
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

function getCoarsePointer() {
  return window.matchMedia("(pointer: coarse)").matches;
}

function getServerCoarsePointer() {
  return false;
}

type TiltCardProps = {
  children: ReactNode;
  className?: string;
  max?: number;
  spotlight?: string;
  style?: CSSProperties;
};

type Point = { x: number; y: number };

// One shared pointer listener for every tilt card on the page.
let lastPointer: Point | null = null;
const pointerListeners = new Set<() => void>();
let pointerAttached = false;

function handlePointerMove(event: PointerEvent) {
  lastPointer = { x: event.clientX, y: event.clientY };
  pointerListeners.forEach((notify) => notify());
}

function subscribePointer(notify: () => void) {
  pointerListeners.add(notify);
  if (!pointerAttached && typeof window !== "undefined") {
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    pointerAttached = true;
  }
  return () => {
    pointerListeners.delete(notify);
    if (pointerListeners.size === 0 && pointerAttached) {
      window.removeEventListener("pointermove", handlePointerMove);
      pointerAttached = false;
    }
  };
}

function getPointer(): Point {
  // Before any pointer movement, aim from the viewport centre so scrolling
  // alone already produces a smooth tilt instead of a static card.
  if (lastPointer) return lastPointer;
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

export default function TiltCard({
  children,
  className = "",
  max = 10,
  spotlight,
  style,
}: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const visible = useRef(false);
  const reduced = useReducedMotion();
  const coarsePointer = useSyncExternalStore(
    subscribeCoarsePointer,
    getCoarsePointer,
    getServerCoarsePointer,
  );
  // Touch devices have no hover pointer to track, so keep cards static
  // instead of running a per-card rAF + getBoundingClientRect loop on
  // every frame while scrolling.
  const isStatic = Boolean(reduced) || coarsePointer;

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const rotateX = useSpring(useTransform(py, [0, 1], [max, -max]), {
    stiffness: 200,
    damping: 25,
  });
  const rotateY = useSpring(useTransform(px, [0, 1], [-max, max]), {
    stiffness: 200,
    damping: 25,
  });

  const glareX = useTransform(px, [0, 1], [0, 100]);
  const glareY = useTransform(py, [0, 1], [0, 100]);
  const glareBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.14), transparent 55%)`;
  const glowBackground = useMotionTemplate`radial-gradient(circle at ${glareX}% ${glareY}%, ${spotlight ?? "transparent"}, transparent 42%)`;

  // If the pointer is over the card, track it. Otherwise drive the tilt from
  // the card's live viewport position, so plain scrolling animates it too.
  const sync = useCallback(() => {
    const el = ref.current;
    if (!el || isStatic) return;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const point = getPointer();
    const inside =
      point.x >= rect.left &&
      point.x <= rect.right &&
      point.y >= rect.top &&
      point.y <= rect.bottom;

    if (inside) {
      px.set(clamp01((point.x - rect.left) / rect.width));
      py.set(clamp01((point.y - rect.top) / rect.height));
    } else {
      const centerY = rect.top + rect.height / 2;
      px.set(0.5);
      py.set(clamp01(1 - centerY / window.innerHeight));
    }
  }, [px, py, isStatic]);

  const stop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const start = useCallback(() => {
    if (rafRef.current || isStatic) return;
    const loop = () => {
      sync();
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
  }, [isStatic, sync]);

  useEffect(() => {
    if (isStatic) {
      px.set(0.5);
      py.set(0.5);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          sync();
          start();
        } else {
          stop();
          px.set(0.5);
          py.set(0.5);
        }
      },
      { rootMargin: "15% 0px", threshold: 0 },
    );

    observer.observe(el);
    const unsubscribe = subscribePointer(() => {
      if (visible.current) sync();
    });
    sync();

    return () => {
      observer.disconnect();
      unsubscribe();
      stop();
    };
  }, [px, py, isStatic, start, stop, sync]);

  return (
    <motion.div
      ref={ref}
      style={{
        ...(style ?? {}),
        rotateX,
        rotateY,
        transformStyle: "preserve-3d",
        perspective: 900,
        backfaceVisibility: "hidden",
      }}
      className={`group relative ${className}`}
    >
      <TiltValuesContext.Provider value={{ px, py }}>
        {children}
        {spotlight && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{ background: glowBackground }}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
              style={{
                background: glowBackground,
                padding: "1px",
                mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
                maskComposite: "exclude",
                WebkitMaskComposite: "xor",
              }}
            />
          </>
        )}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background: glareBackground }}
        />
      </TiltValuesContext.Provider>
    </motion.div>
  );
}
