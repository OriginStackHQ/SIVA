import { useId } from "react";

interface SivaIconProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-5 h-5",
  md: "w-7 h-7",
  lg: "w-12 h-12",
} as const;

export function SivaIcon({ size = "sm", className = "" }: SivaIconProps) {
  const uid = useId().replace(/:/g, "");
  const greenId = `siva-green-${uid}`;
  const yellowId = `siva-yellow-${uid}`;
  const redId = `siva-red-${uid}`;
  const blueId = `siva-blue-${uid}`;

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${SIZE_MAP[size]} ${className}`}
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={greenId} x1="18" y1="18" x2="46" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E8E3E" />
            <stop offset="100%" stopColor="#34A853" />
          </linearGradient>
          <linearGradient id={yellowId} x1="18" y1="18" x2="46" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F9AB00" />
            <stop offset="100%" stopColor="#FBBC04" />
          </linearGradient>
          <linearGradient id={redId} x1="18" y1="18" x2="46" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#C5221F" />
            <stop offset="100%" stopColor="#EA4335" />
          </linearGradient>
          <linearGradient id={blueId} x1="18" y1="18" x2="46" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1A73E8" />
            <stop offset="100%" stopColor="#4285F4" />
          </linearGradient>
        </defs>
        <path
          d="M18 18 A14 14 0 0 1 46 18 L46 32 A14 14 0 0 1 32 18 Z"
          fill={`url(#${greenId})`}
          transform="rotate(0 32 32)"
        />
        <path
          d="M18 18 A14 14 0 0 1 46 18 L46 32 A14 14 0 0 1 32 18 Z"
          fill={`url(#${yellowId})`}
          transform="rotate(90 32 32)"
        />
        <path
          d="M18 18 A14 14 0 0 1 46 18 L46 32 A14 14 0 0 1 32 18 Z"
          fill={`url(#${redId})`}
          transform="rotate(180 32 32)"
        />
        <path
          d="M18 18 A14 14 0 0 1 46 18 L46 32 A14 14 0 0 1 32 18 Z"
          fill={`url(#${blueId})`}
          transform="rotate(270 32 32)"
        />
      </svg>
    </span>
  );
}
