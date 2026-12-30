// Fine-line icons drawn for Ellavoir: one stroke weight, round joins, currentColor.
type IconProps = { className?: string };

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.15,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  viewBox: "0 0 24 24",
};

export function IconSearch({ className = "size-[22px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="10.5" cy="10.5" r="6.25" />
      <path d="M15.2 15.2 20.5 20.5" />
    </svg>
  );
}

export function IconAccount({ className = "size-[22px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="8.2" r="3.7" />
      <path d="M4.6 20.4c.9-3.6 3.9-5.7 7.4-5.7s6.5 2.1 7.4 5.7" />
    </svg>
  );
}

export function IconBag({ className = "size-[22px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5.2 8.4h13.6l-1.1 12.1H6.3z" />
      <path d="M8.9 8.4V7a3.1 3.1 0 0 1 6.2 0v1.4" />
    </svg>
  );
}

export function IconMenu({ className = "size-[22px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 9h17M3.5 15h11" />
    </svg>
  );
}

export function IconClose({ className = "size-[22px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconLock({ className = "size-[18px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="5.5" y="10.5" width="13" height="9.5" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </svg>
  );
}

export function IconCheck({ className = "size-[18px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12.5l4.2 4.2L19 7" className="draw-check" />
    </svg>
  );
}

export function IconInstagram({ className = "size-[20px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.8" />
      <circle cx="12" cy="12" r="3.9" />
      <circle cx="17.2" cy="6.8" r="0.55" fill="currentColor" />
    </svg>
  );
}

export function IconFacebook({ className = "size-[20px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13.6 20.5v-7.6h2.6l.4-3h-3V8.1c0-.9.3-1.5 1.5-1.5h1.6V3.9c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.2H8v3h2.6v7.6" />
    </svg>
  );
}

export function IconPinterest({ className = "size-[20px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M10.6 20.2 12 14.3m0 0c.4.8 1.3 1.3 2.3 1.3 2.4 0 3.9-2.2 3.9-4.8 0-2.8-2.4-4.8-5.6-4.8-3.4 0-5.4 2.3-5.4 4.6 0 1.3.5 2.3 1.4 2.7M12 14.3l.9-3.8" />
    </svg>
  );
}

export function IconTikTok({ className = "size-[20px]" }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M14 3.8v11.1a3.4 3.4 0 1 1-3.4-3.4M14 3.8c.4 2.4 2.1 4.1 4.6 4.3" />
    </svg>
  );
}
