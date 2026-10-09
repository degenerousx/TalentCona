"use client";

import { useLayoutEffect, useRef } from "react";

const STAGE_W = 1440;
const MOBILE_BREAKPOINT = 900;
/** Breathing room above and below the content: a share of the window height, never less than MIN_ROOM. */
const ROOM = 0.09;
const MIN_ROOM = 32;

/**
 * Fits the 1440px-wide auth layout to the window with no scrolling and some
 * breathing room around the content. Sets one CSS zoom factor, --scale: 1 when
 * everything fits at Figma size, smaller when the window is narrower than
 * 1440px or too short to hold `fitHeight` (the tallest column) plus the room.
 * Below 900px the CSS switches to a stacked mobile layout and this does nothing.
 */
export default function ScaledStage({
  className,
  fitHeight,
  children,
}: {
  className?: string;
  /** Height of the tallest column at Figma size. */
  fitHeight: number;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = ref.current;
    if (!stage) return;
    const fit = () => {
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      const room = Math.max(MIN_ROOM, h * ROOM);
      const scale = w < MOBILE_BREAKPOINT ? 1 : Math.min(1, w / STAGE_W, (h - 2 * room) / fitHeight);
      stage.style.setProperty("--scale", String(scale));
      stage.dataset.scaled = "true";
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [fitHeight]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
