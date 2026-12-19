import { useEffect, useRef, useState } from "react";

import { formatINR } from "@/lib/money";

/** Rupee amount that counts up or down to its new value instead of jumping. */
export function AnimatedAmount({ value, maximumFractionDigits = 2 }: { value: number; maximumFractionDigits?: number }) {
  const [shown, setShown] = useState(value);
  const shownRef = useRef(value);

  useEffect(() => {
    const from = shownRef.current;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (from === value || reduceMotion) {
      shownRef.current = value;
      setShown(value);
      return;
    }

    const duration = 160;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = progress === 1 ? value : from + (value - from) * eased;
      shownRef.current = next;
      setShown(next);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);

  // Whole rupees while counting, so the digits do not flicker through paise.
  const settled = shown === value;
  return (
    <span className="tabular-nums" aria-label={formatINR(value, maximumFractionDigits)}>
      {formatINR(settled ? value : Math.round(shown), settled ? maximumFractionDigits : 0)}
    </span>
  );
}
