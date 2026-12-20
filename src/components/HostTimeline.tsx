"use client";

import { useEffect, useState } from "react";

type HostTimelineProps = {
  endsAt: number | null;
  durationMs: number;
};

export function HostTimeline({ endsAt, durationMs }: HostTimelineProps) {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!endsAt || durationMs <= 0) return;
    let frame = 0;
    const tick = () => {
      setNow(Date.now());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [endsAt, durationMs]);

  if (!endsAt || durationMs <= 0) return null;

  const remaining = Math.max(0, endsAt - now);
  const progress = Math.min(1, remaining / durationMs);

  return (
    <div className="timeline-track fixed inset-x-0 top-0 z-30 h-3">
      <div
        className="timeline-fill h-full"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
}
