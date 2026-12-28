import { useEffect } from "react";
import { useLocation } from "react-router";

/**
 * Staggered entrances for every `[data-reveal]` block. Content is visible by
 * default; the hidden start state applies only after this runs (`.motion-ready`).
 */
export function useReveal() {
  const location = useLocation();
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.classList.add("motion-ready");
    const blocks = document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in), [data-reveal-self]:not(.is-in)");
    if (!("IntersectionObserver" in window)) {
      blocks.forEach((block) => block.classList.add("is-in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            observer.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    blocks.forEach((block) => observer.observe(block));
    return () => observer.disconnect();
  }, [location.pathname, location.search]);
}
