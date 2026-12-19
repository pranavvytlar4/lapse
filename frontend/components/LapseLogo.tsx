export function LapseLogo({
  className = "h-9 w-9",
  monochrome = false,
}: {
  className?: string;
  monochrome?: boolean;
}) {
  if (monochrome) {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${className} shrink-0 text-ink transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-rotate-3`}
      >
        <path
          d="M16 12V44C16 48.4183 19.5817 52 24 52H48"
          stroke="currentColor"
          strokeWidth="7.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M28 16C39.0457 16 48 24.9543 48 36"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M28 28C32.4183 28 36 31.5817 36 36"
          stroke="currentColor"
          strokeWidth="5"
          strokeLinecap="round"
          strokeOpacity="0.92"
        />
        <circle cx="48" cy="16" r="4.8" fill="currentColor" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`${className} shrink-0 drop-shadow-[0_2px_10px_rgba(59,130,246,0.32)] transition-transform duration-300 ease-out group-hover:scale-105 group-hover:-rotate-3`}
    >
      <defs>
        <linearGradient id="navLapsePrimary" x1="14" y1="12" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
        <linearGradient id="navLapseArc" x1="28" y1="16" x2="48" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
      </defs>
      <path
        d="M16 12V44C16 48.4183 19.5817 52 24 52H48"
        stroke="url(#navLapsePrimary)"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 16C39.0457 16 48 24.9543 48 36"
        stroke="url(#navLapseArc)"
        strokeWidth="5.5"
        strokeLinecap="round"
        className="lapse-arc-breathe"
      />
      <path
        d="M28 28C32.4183 28 36 31.5817 36 36"
        stroke="#A78BFA"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <circle cx="48" cy="16" r="4.5" fill="#38BDF8" className="lapse-pulse-soft" />
    </svg>
  );
}
