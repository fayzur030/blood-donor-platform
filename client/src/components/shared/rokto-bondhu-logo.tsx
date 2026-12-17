import type { CSSProperties } from "react"

import { cn } from "@/lib/utils"

export interface RoktoBondhuLogoProps {
  className?: string
  /** Show the tagline below the brand name. @default true */
  showTagline?: boolean
  /** Icon size in pixels. Controls the mark and scales spacing proportionally. @default 44 */
  iconSize?: number
}

export function RoktoBondhuLogo({
  className,
  showTagline = true,
  iconSize = 44,
}: RoktoBondhuLogoProps) {
  const markStyle: CSSProperties = {
    width: iconSize,
    height: iconSize,
  }

  return (
    <div
      className={cn("inline-flex items-center gap-3 text-foreground", className)}
      aria-label="RoktoBondhu - Donate Blood, Save Lives"
      role="img"
    >
      <span
        className="relative inline-flex shrink-0 items-center justify-center"
        style={markStyle}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <linearGradient
              id="rokto-bondhu-drop-fill"
              x1="20"
              y1="12"
              x2="46"
              y2="56"
              gradientUnits="userSpaceOnUse"
            >
              <stop stopColor="var(--brand-hemoglobin-500, #ef4444)" />
              <stop
                offset="1"
                stopColor="var(--brand-hemoglobin-700, #b91c1c)"
              />
            </linearGradient>
          </defs>

          {/* Soft outer glow for contrast on both themes */}
          <path
            d="M32 6C32 6 12.5 28.1 12.5 40.2C12.5 51.24 21.23 59 32 59C42.77 59 51.5 51.24 51.5 40.2C51.5 28.1 32 6 32 6Z"
            className="fill-primary/10 dark:fill-primary/15"
          />

          {/* Blood drop */}
          <path
            d="M32 8.5C32 8.5 15 28.9 15 39.8C15 49.52 22.72 56.5 32 56.5C41.28 56.5 49 49.52 49 39.8C49 28.9 32 8.5 32 8.5Z"
            fill="url(#rokto-bondhu-drop-fill)"
          />

          {/* Inner highlight */}
          <path
            d="M24.2 25.2C22 28.9 20.3 32.9 19.8 36.4C19.5 38.8 19.9 41.2 21 43.2"
            stroke="white"
            strokeOpacity="0.45"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <ellipse
            cx="24.5"
            cy="22.5"
            rx="2.4"
            ry="4.2"
            transform="rotate(28 24.5 22.5)"
            className="fill-white/35"
          />

          {/* Subtle heart/medical symbol */}
          <path
            d="M32 45.2L30.98 44.27C26.2 39.9 23.2 37.14 23.2 33.62C23.2 30.86 25.35 28.7 28.1 28.7C29.66 28.7 31.17 29.43 32.15 30.6C33.13 29.43 34.64 28.7 36.2 28.7C38.95 28.7 41.1 30.86 41.1 33.62C41.1 37.14 38.1 39.9 33.32 44.28L32 45.2Z"
            className="fill-white/92"
          />
          <path
            d="M32 31.9V41.1M27.8 36.5H36.2"
            stroke="var(--brand-hemoglobin-600, #dc2626)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <span className="min-w-0 flex flex-col justify-center">
        <span className="font-heading text-[1.35rem] font-bold leading-none tracking-[-0.02em] text-foreground sm:text-[1.55rem]">
          Rokto
          <span className="text-primary">Bondhu</span>
        </span>
        {showTagline ? (
          <span className="mt-1 text-[0.68rem] font-medium leading-tight tracking-[0.01em] text-muted-foreground sm:text-[0.74rem]">
            Donate Blood, Save Lives.
          </span>
        ) : null}
      </span>
    </div>
  )
}
