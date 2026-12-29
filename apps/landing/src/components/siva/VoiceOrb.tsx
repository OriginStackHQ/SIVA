import { useEffect, useRef } from "react";
import type { SessionStatus } from "../../core/session";

interface VoiceOrbProps {
  status: SessionStatus;
  muted: boolean;
  audioLevel: number;
  compact?: boolean;
}

interface Palette {
  primary: string;
  secondary: string;
  accent: string;
  quaternary: string;
  core: string;
  ringAlpha: number;
}

const ORB_COLORS = {
  primary: "66, 133, 244",
  secondary: "52, 168, 83",
  accent: "251, 188, 4",
  quaternary: "234, 67, 53",
  core: "5, 5, 7",
};

const RING_ARCS = [
  { color: "66, 133, 244", center: Math.PI * 1.25 },
  { color: "234, 67, 53", center: Math.PI * 1.75 },
  { color: "251, 188, 4", center: Math.PI * 0.25 },
  { color: "52, 168, 83", center: Math.PI * 0.75 },
];

function getPalette(status: SessionStatus, muted: boolean): Palette {
  if (status === "Error") {
    return {
      primary: "242, 109, 125",
      secondary: "255, 165, 174",
      accent: "255, 200, 205",
      quaternary: "255, 230, 235",
      core: "30, 8, 14",
      ringAlpha: 0.76,
    };
  }
  if (muted && status !== "Stopped" && status !== "Starting") {
    return {
      primary: "245, 176, 65",
      secondary: "253, 210, 120",
      accent: "255, 230, 170",
      quaternary: "255, 245, 210",
      core: "24, 16, 6",
      ringAlpha: 0.54,
    };
  }
  switch (status) {
    case "Starting":
    case "Thinking":
      return {
        primary: ORB_COLORS.secondary,
        secondary: ORB_COLORS.primary,
        accent: ORB_COLORS.accent,
        quaternary: ORB_COLORS.quaternary,
        core: ORB_COLORS.core,
        ringAlpha: 0.76,
      };
    case "Hearing you":
      return {
        primary: ORB_COLORS.primary,
        secondary: ORB_COLORS.secondary,
        accent: ORB_COLORS.accent,
        quaternary: ORB_COLORS.quaternary,
        core: ORB_COLORS.core,
        ringAlpha: 0.9,
      };
    case "Speaking":
      return {
        primary: ORB_COLORS.secondary,
        secondary: ORB_COLORS.accent,
        accent: ORB_COLORS.primary,
        quaternary: ORB_COLORS.quaternary,
        core: ORB_COLORS.core,
        ringAlpha: 0.92,
      };
    case "Ready":
      return {
        primary: ORB_COLORS.primary,
        secondary: ORB_COLORS.secondary,
        accent: ORB_COLORS.accent,
        quaternary: ORB_COLORS.quaternary,
        core: ORB_COLORS.core,
        ringAlpha: 0.5,
      };
    case "Listening":
      return {
        primary: ORB_COLORS.primary,
        secondary: ORB_COLORS.secondary,
        accent: ORB_COLORS.accent,
        quaternary: ORB_COLORS.quaternary,
        core: ORB_COLORS.core,
        ringAlpha: 0.72,
      };
    case "Stopped":
    default:
      return {
        primary: "120, 146, 198",
        secondary: "95, 118, 164",
        accent: "152, 178, 224",
        quaternary: "184, 204, 236",
        core: "18, 24, 38",
        ringAlpha: 0.75,
      };
  }
}

export function VoiceOrb({ status, muted, audioLevel, compact = false }: VoiceOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbBufferRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({ status, muted, audioLevel, compact });
  const drawNowRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    stateRef.current = { status, muted, audioLevel, compact };
  }, [status, muted, audioLevel, compact]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) drawNowRef.current?.();
  }, [status, muted, audioLevel, compact]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let isVisible = true;
    let smoothLevel = 0;
    let phase = 0;

    const draw = (timestamp: number) => {
      rafId = 0;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(rect.width, 32);
      const height = Math.max(rect.height, 32);

      if (
        canvas.width !== Math.round(width * dpr) ||
        canvas.height !== Math.round(height * dpr)
      ) {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const {
        status: currentStatus,
        muted: isMuted,
        audioLevel: targetLevel,
        compact: isCompact,
      } = stateRef.current;
      const palette = getPalette(currentStatus, isMuted);

      const isActiveSpeech =
        !isMuted && (currentStatus === "Speaking" || currentStatus === "Hearing you");
      const isProcessing = currentStatus === "Starting" || currentStatus === "Thinking";
      const isListening = !isMuted && currentStatus === "Listening";
      const isReady = !isMuted && currentStatus === "Ready";
      const isStopped = currentStatus === "Stopped";
      const isError = currentStatus === "Error";

      const baseTarget = isActiveSpeech
        ? Math.max(0.24, targetLevel)
        : isListening
          ? Math.max(0.06, targetLevel)
          : isProcessing
            ? 0.16
            : isReady
              ? 0.05
              : 0.06;

      if (prefersReducedMotion) {
        smoothLevel = baseTarget;
      } else {
        const rate = baseTarget > smoothLevel ? 0.24 : 0.08;
        smoothLevel += (baseTarget - smoothLevel) * rate;
        phase = timestamp * 0.001;
      }

      const cx = width / 2;
      const cy = height / 2;
      const minDim = Math.min(width, height);
      const orbRadius =
        minDim *
        (isCompact ? 0.36 : 0.31) *
        (1 + smoothLevel * (isActiveSpeech ? 0.06 : 0.03));
      const breathe = Math.sin(phase * 1.8) * 0.5 + 0.5;
      const energy = isActiveSpeech
        ? 1
        : isListening
          ? 0.75
          : isProcessing
            ? 0.9
            : isReady
              ? 0.35
              : 0.22;
      const waveSpeed = phase * (0.85 + energy * 1.15);

      const auraStrength = isStopped ? 0.65 : isMuted ? 0.75 : isError ? 0.85 : 1;
      const auraRadius = minDim * 0.5;
      const aura = ctx.createRadialGradient(cx, cy, orbRadius * 0.62, cx, cy, auraRadius);
      aura.addColorStop(
        0,
        `rgba(${palette.primary}, ${(0.22 + smoothLevel * 0.24) * auraStrength})`
      );
      aura.addColorStop(
        0.56,
        `rgba(${palette.secondary}, ${(0.08 + smoothLevel * 0.1) * auraStrength})`
      );
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraRadius, 0, Math.PI * 2);
      ctx.fill();

      if (!isStopped && !isError && !isMuted) {
        if (isActiveSpeech || isListening) {
          const rippleCount = isCompact ? 2 : 3;
          for (let i = 0; i < rippleCount; i++) {
            const t = (phase * (0.35 + energy * 0.25) + i / rippleCount) % 1;
            const ringRadius = orbRadius * (1.04 + t * (isCompact ? 0.22 : 0.44));
            const alpha = (1 - t) * (0.24 + smoothLevel * 0.24);
            ctx.strokeStyle = `rgba(${i % 2 === 0 ? palette.accent : palette.secondary}, ${alpha})`;
            ctx.lineWidth = isCompact ? 1 : 1.4;
            ctx.beginPath();
            ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (isReady) {
          ctx.strokeStyle = `rgba(${palette.accent}, ${0.16 + breathe * 0.16})`;
          ctx.lineWidth = isCompact ? 1 : 1.3;
          ctx.beginPath();
          ctx.arc(cx, cy, orbRadius * 1.12, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Render inner orb onto an offscreen buffer and mask strictly to a circle
      // via destination-in compositing so gradients and soft glow never bleed
      // into a square bounding box on any GPU or software renderer.
      const orbSize = Math.max(16, Math.ceil(orbRadius * 2));
      const bufSize = Math.ceil(orbSize * dpr);
      let orbCanvas = orbBufferRef.current;
      if (!orbCanvas) {
        orbCanvas = document.createElement("canvas");
        orbBufferRef.current = orbCanvas;
      }
      if (orbCanvas.width !== bufSize || orbCanvas.height !== bufSize) {
        orbCanvas.width = bufSize;
        orbCanvas.height = bufSize;
      }
      const octx = orbCanvas.getContext("2d");
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        octx.clearRect(0, 0, orbSize, orbSize);
        const oc = orbSize / 2;

        const baseGrad = octx.createLinearGradient(oc, 0, oc, orbSize);
        baseGrad.addColorStop(0, `rgba(${palette.core}, 0.98)`);
        baseGrad.addColorStop(0.58, `rgba(${palette.core}, 0.94)`);
        baseGrad.addColorStop(1, `rgba(${palette.primary}, 0.34)`);
        octx.fillStyle = baseGrad;
        octx.fillRect(0, 0, orbSize, orbSize);

        const waveAmplitude = orbRadius * (0.15 + smoothLevel * 0.22);
        const waveBase = oc + orbRadius * (0.12 - smoothLevel * 0.18);
        const waveStrength = isStopped ? 0.8 : isMuted ? 0.72 : isError ? 0.82 : 1;

        const drawWave = (
          baseOffset: number,
          ampScale: number,
          alphaScale: number
        ) => {
          const baseY = waveBase + orbRadius * baseOffset;
          const amp = waveAmplitude * ampScale;
          const steps = 28;
          const left = -2;
          const right = orbSize + 2;
          octx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = left + (right - left) * t;
            const nx = (x - oc) / orbRadius;
            const y =
              baseY +
              Math.sin(nx * 2.4 + waveSpeed) * amp +
              Math.sin(nx * 4.1 - waveSpeed * 0.7 + 1.3) * amp * 0.45 +
              Math.sin(nx * 1.3 + waveSpeed * 0.4 + 2.1) * amp * 0.3;
            if (i === 0) octx.moveTo(x, y);
            else octx.lineTo(x, y);
          }
          octx.lineTo(right, orbSize + 4);
          octx.lineTo(left, orbSize + 4);
          octx.closePath();
          const grad = octx.createLinearGradient(0, oc, orbSize, oc);
          grad.addColorStop(0, `rgba(${palette.accent}, ${0.08 * alphaScale})`);
          grad.addColorStop(0.22, `rgba(${palette.accent}, ${0.86 * alphaScale})`);
          grad.addColorStop(0.45, `rgba(${palette.primary}, ${0.82 * alphaScale})`);
          grad.addColorStop(0.68, `rgba(${palette.secondary}, ${0.78 * alphaScale})`);
          grad.addColorStop(0.88, `rgba(${palette.quaternary}, ${0.72 * alphaScale})`);
          grad.addColorStop(1, `rgba(${palette.quaternary}, ${0.08 * alphaScale})`);
          octx.fillStyle = grad;
          octx.fill();
        };

        drawWave(-0.1, 1.32, 0.24 * waveStrength);
        drawWave(0.02, 1.12, 0.42 * waveStrength);
        drawWave(0.18, 1.0, 0.92 * waveStrength);

        const bottomGlow = octx.createRadialGradient(
          oc - orbRadius * 0.12,
          oc + orbRadius * 0.58,
          0,
          oc - orbRadius * 0.12,
          oc + orbRadius * 0.58,
          orbRadius * 0.9
        );
        bottomGlow.addColorStop(
          0,
          `rgba(${palette.accent}, ${(0.28 + smoothLevel * 0.22) * waveStrength})`
        );
        bottomGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
        octx.fillStyle = bottomGlow;
        octx.fillRect(0, 0, orbSize, orbSize);

        const topShade = octx.createLinearGradient(oc, 0, oc, orbSize);
        topShade.addColorStop(0, "rgba(3, 6, 14, 0.55)");
        topShade.addColorStop(0.45, "rgba(3, 6, 14, 0.12)");
        topShade.addColorStop(1, "rgba(3, 6, 14, 0)");
        octx.fillStyle = topShade;
        octx.fillRect(0, 0, orbSize, orbSize);

        // Strictly punch out everything outside the circle radius
        octx.globalCompositeOperation = "destination-in";
        octx.fillStyle = "#000000";
        octx.beginPath();
        octx.arc(oc, oc, orbRadius, 0, Math.PI * 2);
        octx.fill();
        octx.globalCompositeOperation = "source-over";

        ctx.drawImage(orbCanvas, cx - oc, cy - oc, orbSize, orbSize);
      }

      const ringRadius = orbRadius * 1.16;
      const ringWidth = isCompact ? 1.8 : 2.6;
      const ringAlpha =
        (isStopped ? 0.85 : isMuted ? 0.72 : isError ? 0.82 : 0.92) *
        (0.75 + smoothLevel * 0.25);
      const ringRotation = isStopped ? 0 : phase * (isProcessing ? 1.4 : 0.18);
      const ringSpan = Math.PI * 0.19;
      ctx.lineCap = "round";
      ctx.lineWidth = ringWidth;
      for (let i = 0; i < RING_ARCS.length; i++) {
        const arc = RING_ARCS[i];
        const ringColor = isStopped ? palette.primary : arc.color;
        ctx.strokeStyle = `rgba(${ringColor}, ${ringAlpha})`;
        ctx.beginPath();
        ctx.arc(
          cx,
          cy,
          ringRadius,
          arc.center - ringSpan + ringRotation,
          arc.center + ringSpan + ringRotation
        );
        ctx.stroke();
      }

      if (!prefersReducedMotion && isVisible && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const startIfActive = () => {
      if (!prefersReducedMotion && isVisible && !document.hidden && !rafId) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              isVisible = entries[0]?.isIntersecting ?? true;
              if (isVisible) startIfActive();
              else stopLoop();
            },
            { threshold: 0.01 }
          )
        : null;
    observer?.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) stopLoop();
      else startIfActive();
    };
    document.addEventListener("visibilitychange", onVisibility);

    drawNowRef.current = () => draw(performance.now());
    draw(performance.now());
    return () => {
      drawNowRef.current = null;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      stopLoop();
    };
  }, []);

  return (
    <div
      className={
        compact
          ? "relative flex items-center justify-center w-10 h-10 shrink-0 select-none pointer-events-none"
          : "relative flex items-center justify-center w-full max-w-[240px] aspect-square mx-auto select-none pointer-events-none"
      }
      data-testid="voice-orb"
      data-status={status}
      data-muted={muted ? "true" : "false"}
    >
      <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />
    </div>
  );
}
