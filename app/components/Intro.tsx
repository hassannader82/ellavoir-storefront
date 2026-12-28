import { EllavoirLogo } from "./EllavoirLogo";

/**
 * The opening ritual, once per visit: the diamond is drawn in a gold line, the name
 * appears, and the curtain lifts. Pure CSS, so it plays and clears even before the
 * page's script loads; a tiny inline script in <head> skips it on later pages.
 */
export function Intro() {
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-mark">
        <svg viewBox="0 0 64 48" className="intro-diamond">
          <path pathLength={1} d="M17 2 H47 L62 14 L32 46 L2 14 Z" />
          <path pathLength={1} d="M2 14 H62" />
          <path pathLength={1} d="M17 2 L24 14 L32 2 L40 14 L47 2" />
          <path pathLength={1} d="M24 14 L32 46 L40 14" />
        </svg>
        <EllavoirLogo decorative className="intro-word" />
      </div>
    </div>
  );
}

export const INTRO_SCRIPT = `try{var d=document.documentElement;if(sessionStorage.getItem("ev-intro")){d.classList.add("intro-seen")}else{sessionStorage.setItem("ev-intro","1")}if(window.matchMedia("(prefers-reduced-motion: reduce)").matches){d.classList.add("intro-seen")}}catch(e){}`;
