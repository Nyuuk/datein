import React from "react";

export interface BrandLogoProps {
  showWordmark?: boolean;
  size?: "sm" | "md";
  className?: string;
}

const SIZE_STYLES = {
  sm: {
    icon: "h-8 w-8",
    wordmark: "text-base font-extrabold tracking-tight",
    gap: "gap-2",
  },
  md: {
    icon: "h-8 w-8",
    wordmark: "text-xl font-extrabold tracking-tight",
    gap: "gap-2.5",
  },
} as const;

/**
 * Reusable `datein` brand emblem (keepsake envelope + rose wax-seal heart)
 * synchronized with `public/logo.svg` and `docs/BRANDING.md`.
 */
export default function BrandLogo({
  showWordmark = true,
  size = "md",
  className = "",
}: BrandLogoProps) {
  const styles = SIZE_STYLES[size];

  return (
    <span className={`inline-flex items-center ${styles.gap} ${className}`.trim()}>
      <svg
        viewBox="0 0 128 128"
        className={`${styles.icon} shrink-0`}
        aria-hidden={showWordmark ? "true" : undefined}
        role={showWordmark ? undefined : "img"}
        aria-label={showWordmark ? undefined : "datein"}
      >
        <rect
          x="4"
          y="4"
          width="120"
          height="120"
          rx="28"
          fill="#FFFDFB"
          stroke="#E2E8F0"
          strokeWidth="2"
        />
        <path
          d="M 39 28 H 89 A 4 4 0 0 1 93 32 V 35 A 3.5 3.5 0 0 0 93 42 V 50 H 35 V 42 A 3.5 3.5 0 0 0 35 35 V 32 A 4 4 0 0 1 39 28 Z"
          fill="#FFF1F2"
          stroke="#0F172A"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <line
          x1="46"
          y1="36"
          x2="66"
          y2="36"
          stroke="#BE123C"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <line
          x1="46"
          y1="42"
          x2="80"
          y2="42"
          stroke="#475569"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.65"
        />
        <rect
          x="24"
          y="46"
          width="80"
          height="54"
          rx="8"
          fill="#FFFFFF"
          stroke="#0F172A"
          strokeWidth="3"
        />
        <path
          d="M 27 97 L 53 73"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 101 97 L 75 73"
          fill="none"
          stroke="#E2E8F0"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M 25.5 47.5 L 64 76 L 102.5 47.5"
          fill="#FFFDFB"
          stroke="#0F172A"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="64" cy="75" r="14" fill="#BE123C" />
        <circle cx="64" cy="75" r="11" fill="#E11D48" />
        <path
          d="M 64 81.2 C 64 81.2 57.2 76.9 57.2 73.1 C 57.2 70.9 58.9 69.3 61 69.3 C 62.3 69.3 63.4 70 64 71.2 C 64.6 70 65.7 69.3 67 69.3 C 69.1 69.3 70.8 70.9 70.8 73.1 C 70.8 76.9 64 81.2 64 81.2 Z"
          fill="#FFFDFB"
        />
      </svg>
      {showWordmark && (
        <span className={`${styles.wordmark} text-slate-900`}>
          datein
          <span className="text-rose-600" aria-hidden="true">
            .
          </span>
        </span>
      )}
    </span>
  );
}
