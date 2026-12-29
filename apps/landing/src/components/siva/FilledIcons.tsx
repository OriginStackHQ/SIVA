import { useId } from "react";

interface IconProps {
  className?: string;
}

export function MicFilled({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
      <path
        d="M5 11a7 7 0 0 0 14 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12 18v3M8.5 21h7"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MicOffFilled({ className }: IconProps) {
  const uid = useId().replace(/:/g, "");
  const maskId = `mic-off-mask-${uid}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <line
            x1="2.5"
            y1="2.5"
            x2="21.5"
            y2="21.5"
            stroke="black"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <line
            x1="2.5"
            y1="2.5"
            x2="21.5"
            y2="21.5"
            stroke="white"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <rect x="9" y="2" width="6" height="12" rx="3" fill="currentColor" />
        <path
          d="M5 11a7 7 0 0 0 14 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M12 18v3M8.5 21h7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line
          x1="2.5"
          y1="2.5"
          x2="21.5"
          y2="21.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function MonitorFilled({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="3" width="20" height="14" rx="2" fill="currentColor" />
      <path
        d="M8 21h8M12 17v4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MonitorOffFilled({ className }: IconProps) {
  const uid = useId().replace(/:/g, "");
  const maskId = `monitor-off-mask-${uid}`;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect width="24" height="24" fill="white" />
          <line
            x1="2.5"
            y1="2.5"
            x2="21.5"
            y2="21.5"
            stroke="black"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <rect x="2" y="3" width="20" height="14" rx="2" fill="currentColor" />
        <path
          d="M8 21h8M12 17v4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}
