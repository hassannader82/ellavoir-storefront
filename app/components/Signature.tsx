import { useEffect, useRef } from "react";

/**
 * Ellavoir's signature interactions, wired once for the whole site:
 * - a fine gold ring that follows the pointer and reads "View" over jewelry photographs;
 * - a magnifier on product photographs ([data-zoom]).
 * Fine pointers only; nothing here hides or replaces the system cursor.
 */
export function Signature() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!fine) return;
    const el = ring.current;
    let x = -100;
    let y = -100;
    let cx = x;
    let cy = y;
    let frame = 0;

    const tick = () => {
      cx += (x - cx) * (still ? 1 : 0.2);
      cy += (y - cy) * (still ? 1 : 0.2);
      if (el) el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);

    const onMove = (event: PointerEvent) => {
      x = event.clientX;
      y = event.clientY;
      const target = event.target instanceof Element ? event.target : null;
      const view = target?.closest("[data-cursor]");
      if (el) {
        el.classList.add("is-live");
        el.classList.toggle("is-view", Boolean(view));
        el.dataset.label = view?.getAttribute("data-cursor") ?? "";
      }
      const zoom = target?.closest<HTMLElement>("[data-zoom]");
      if (zoom) {
        const img = zoom.querySelector("img");
        const rect = zoom.getBoundingClientRect();
        if (img) {
          img.style.transformOrigin = `${((x - rect.left) / rect.width) * 100}% ${((y - rect.top) / rect.height) * 100}%`;
        }
      }
    };
    const onLeave = () => el?.classList.remove("is-live");

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return <div ref={ring} className="cursor-ring" aria-hidden="true" />;
}
