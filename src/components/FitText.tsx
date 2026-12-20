"use client";

import { useLayoutEffect, useRef, type HTMLAttributes, type Ref } from "react";

type FitTextTag = "p" | "h1" | "h2" | "span";

type FitTextProps = HTMLAttributes<HTMLElement> & {
  as?: FitTextTag;
  text: string;
  maxLines?: number;
  minPx?: number;
};

function lineHeightPx(el: HTMLElement) {
  const styles = getComputedStyle(el);
  const fontSize = parseFloat(styles.fontSize);
  if (styles.lineHeight === "normal") return fontSize * 1.2;
  const parsed = parseFloat(styles.lineHeight);
  return Number.isFinite(parsed) ? parsed : fontSize * 1.2;
}

function fitsLines(el: HTMLElement, maxLines: number) {
  return el.scrollHeight <= lineHeightPx(el) * maxLines + 1;
}

function fitNode(node: HTMLElement, maxLines: number, minPx: number) {
  node.style.fontSize = "";
  node.style.maxHeight = "";
  node.style.overflowY = "";

  const start = parseFloat(getComputedStyle(node).fontSize);
  if (!Number.isFinite(start) || start <= 0) return;

  let low = Math.min(minPx, start);
  let high = start;
  let best = low;

  node.style.fontSize = `${high}px`;
  if (fitsLines(node, maxLines)) {
    best = high;
  } else {
    while (high - low > 0.4) {
      const mid = (low + high) / 2;
      node.style.fontSize = `${mid}px`;
      if (fitsLines(node, maxLines)) {
        best = mid;
        low = mid;
      } else {
        high = mid;
      }
    }
  }
  node.style.fontSize = `${best}px`;

  if (!fitsLines(node, maxLines)) {
    node.style.fontSize = `${Math.min(minPx, start)}px`;
  }
}

export function FitText({
  as = "p",
  text,
  maxLines = 4,
  minPx = 14,
  className = "",
  ...rest
}: FitTextProps) {
  const ref = useRef<HTMLElement | null>(null);
  const classes = `fit-text ${className}`.trim();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;

    let cancelled = false;

    const fit = () => {
      if (cancelled || !ref.current) return;
      fitNode(ref.current, maxLines, minPx);
    };

    fit();
    void document.fonts?.ready.then(() => {
      if (!cancelled) fit();
    });

    const observed = el.parentElement ?? document.documentElement;
    let lastWidth = observed.clientWidth;
    const refitIfWidthChanged = () => {
      const width = observed.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      fit();
    };
    const observer = new ResizeObserver(refitIfWidthChanged);
    observer.observe(observed);
    window.addEventListener("resize", refitIfWidthChanged);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener("resize", refitIfWidthChanged);
    };
  }, [maxLines, minPx, text]);

  if (as === "h1") {
    return (
      <h1 {...rest} ref={ref as Ref<HTMLHeadingElement>} className={classes}>
        {text}
      </h1>
    );
  }
  if (as === "h2") {
    return (
      <h2 {...rest} ref={ref as Ref<HTMLHeadingElement>} className={classes}>
        {text}
      </h2>
    );
  }
  if (as === "span") {
    return (
      <span {...rest} ref={ref as Ref<HTMLSpanElement>} className={classes}>
        {text}
      </span>
    );
  }
  return (
    <p {...rest} ref={ref as Ref<HTMLParagraphElement>} className={classes}>
      {text}
    </p>
  );
}
