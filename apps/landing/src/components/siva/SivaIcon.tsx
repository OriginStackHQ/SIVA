interface SivaIconProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  className?: string;
  spinOnce?: boolean;
}

const SIZE_MAP = {
  xs: "w-4 h-4",
  sm: "w-5 h-5",
  md: "w-7 h-7",
  lg: "w-11 h-11",
  xl: "w-16 h-16",
} as const;

const PETAL_PATH = "M18 18 A14 14 0 0 1 46 18 L46 32 A14 14 0 0 1 32 18 Z";

/**
 * Official SIVA 4-petal logo mark.
 * Uses four separate <path> elements so each petal keeps its own solid fill.
 */
export function SivaIcon({
  size = "sm",
  className = "",
  spinOnce = false,
}: SivaIconProps) {
  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 ${SIZE_MAP[size]} ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="w-full h-full overflow-visible"
        aria-hidden="true"
      >
        <g className={spinOnce ? "siva-logo-spin-once" : "siva-logo-petals"}>
          <path d={PETAL_PATH} fill="#34A853" transform="rotate(0 32 32)" />
          <path d={PETAL_PATH} fill="#FBBC04" transform="rotate(90 32 32)" />
          <path d={PETAL_PATH} fill="#EA4335" transform="rotate(180 32 32)" />
          <path d={PETAL_PATH} fill="#4285F4" transform="rotate(270 32 32)" />
        </g>
      </svg>
    </span>
  );
}
