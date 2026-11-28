"use client";

import React from "react";

interface WaveformLoaderProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  fullScreen?: boolean;
  className?: string;
}

const BAR_DELAYS = ["0ms", "110ms", "220ms", "330ms", "440ms"];

export function WaveformLoader({
  label,
  size = "md",
  fullScreen = false,
  className = "",
}: WaveformLoaderProps) {
  const barSize =
    size === "sm"
      ? "w-[2px] h-3.5"
      : size === "lg"
      ? "w-[3px] h-7"
      : "w-[2.5px] h-5";

  const gap = size === "sm" ? "gap-[2.5px]" : "gap-[3.5px]";

  const content = (
    <div
      className={`inline-flex items-center gap-3 ${className}`}
      role="status"
      aria-live="polite"
      aria-label={label || "Loading"}
    >
      <div className={`flex items-center ${gap}`}>
        {BAR_DELAYS.map((delay, idx) => (
          <span
            key={idx}
            style={{ animationDelay: delay }}
            className={`${barSize} rounded-full bg-white animate-void-wave`}
          />
        ))}
      </div>
      {label && (
        <span className="text-xs font-mono text-text-muted tracking-tight">
          {label}
        </span>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-[60vh] w-full flex flex-col items-center justify-center gap-3 bg-[#080809]">
        {content}
      </div>
    );
  }

  return content;
}
