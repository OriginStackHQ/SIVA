import { useId } from "react";

interface SivaIconProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: "w-5 h-5 rounded-[6px]",
  md: "w-7 h-7 rounded-[8px]",
  lg: "w-12 h-12 rounded-[14px]",
} as const;

export function SivaIcon({ size = "sm", className = "" }: SivaIconProps) {
  const uid = useId().replace(/:/g, "");
  const bgId = `siva-bg-${uid}`;
  const gradId = `siva-grad-${uid}`;

  return (
    <span
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 shadow-[0_2px_10px_-2px_rgba(0,0,0,0.55)] ${SIZE_MAP[size]} ${className}`}
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0E1325" />
            <stop offset="100%" stopColor="#090B14" />
          </linearGradient>
          <linearGradient id={gradId} x1="10" y1="14" x2="54" y2="50" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4285F4" />
            <stop offset="52%" stopColor="#9B72CB" />
            <stop offset="100%" stopColor="#D96570" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="15.25"
          stroke="white"
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />
        <path
          d="M32 10L37.6 26.4L54 32L37.6 37.6L32 54L26.4 37.6L10 32L26.4 26.4L32 10Z"
          fill={`url(#${gradId})`}
          fillOpacity="0.88"
        />
        <path
          d="M21.5 18.5C19.2 22.8 18 27.3 18 32C18 36.7 19.2 41.2 21.5 45.5"
          stroke="#E8F0FE"
          strokeOpacity="0.78"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M42.5 18.5C44.8 22.8 46 27.3 46 32C46 36.7 44.8 41.2 42.5 45.5"
          stroke="#FDECEF"
          strokeOpacity="0.78"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <path
          d="M15.5 23C14 25.8 13.2 28.9 13.2 32C13.2 35.1 14 38.2 15.5 41"
          stroke="#8AB4F8"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M48.5 23C50 25.8 50.8 28.9 50.8 32C50.8 35.1 50 38.2 48.5 41"
          stroke="#E49AA2"
          strokeOpacity="0.6"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
