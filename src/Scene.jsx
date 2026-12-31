import { useState } from "react";

import { useBodyClass } from "./useBodyClass.js";

/** O personagem que aparece por trás da mesa, com o arco-íris em movimento. */
export function Scene() {
  return (
    <div className="scene" aria-hidden="true">
      <div className="flow" />
      <svg viewBox="56 160 400 260" focusable="false">
        <defs>
          <radialGradient
            id="face"
            gradientUnits="userSpaceOnUse"
            cx="256"
            cy="330"
            r="190"
          >
            <stop offset="0" stopColor="#FFF6E4" />
            <stop offset=".55" stopColor="#FFD08E" />
            <stop offset="1" stopColor="#FF7A33" />
          </radialGradient>
          <clipPath id="desk">
            <path d="M-200 -200H712V356.6H-200Z" />
          </clipPath>
        </defs>
        <g clipPath="url(#desk)">
          <g className="peek">
            <circle cx="256" cy="330" r="150" fill="url(#face)" />
            <g className="eyes">
              <path
                className="smile"
                d="M180 296q24 -40 48 0M284 296q24 -40 48 0"
                fill="none"
                stroke="#160806"
                strokeWidth="16"
                strokeLinecap="round"
              />
              <g className="lids">
                <ellipse cx="204" cy="290" rx="24" ry="36" fill="#160806" />
                <ellipse cx="308" cy="290" rx="24" ry="36" fill="#160806" />
              </g>
            </g>
          </g>
        </g>
        <path
          d="M88 372a30 30 0 0 1 60 0v18a30 30 0 0 1 -60 0ZM364 372a30 30 0 0 1 60 0v18a30 30 0 0 1 -60 0Z"
          fill="#FFB45E"
        />
      </svg>
    </div>
  );
}

export function MotionButton({ t }) {
  const [isPaused, setIsPaused] = useState(false);
  useBodyClass("paused", isPaused);
  return (
    <button
      className="motion"
      type="button"
      aria-label={isPaused ? t.resume : t.pause}
      onClick={() => setIsPaused(!isPaused)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path className="to-pause" d="M7 5h3v14H7zM14 5h3v14h-3z" />
        <path className="to-resume" d="M8 5l11 7-11 7z" />
      </svg>
    </button>
  );
}
