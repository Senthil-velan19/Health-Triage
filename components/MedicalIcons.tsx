"use client";

import React from "react";

/**
 * Clean anatomical Lungs SVG icon matching the EdgeTriage brand mark,
 * Diagnosis banner, and History / Queue status pills.
 */
export function LungsIcon({
  className = "w-6 h-6",
  strokeWidth = 1.8,
}: {
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Trachea */}
      <path
        d="M18 4.5V14.5M18 14.5L13.5 18.5M18 14.5L22.5 18.5"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Left Lung */}
      <path
        d="M15 11.2C11.5 10.6 7.8 14 6.5 19.2C5.2 24.4 5.5 28.8 7.5 29.8C9.2 30.6 12.2 28.8 14.2 27.6C15.1 27.1 15.6 26.2 15.6 25.1V13.2C15.6 12.1 15.4 11.3 15 11.2Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Left Bronchioles */}
      <path
        d="M13.5 18.5L10.2 21.2M12.2 19.6L11.5 23.6"
        stroke="currentColor"
        strokeWidth={strokeWidth * 0.85}
        strokeLinecap="round"
      />
      {/* Right Lung */}
      <path
        d="M21 11.2C24.5 10.6 28.2 14 29.5 19.2C30.8 24.4 30.5 28.8 28.5 29.8C26.8 30.6 23.8 28.8 21.8 27.6C20.9 27.1 20.4 26.2 20.4 25.1V13.2C20.4 12.1 20.6 11.3 21 11.2Z"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Right Bronchioles */}
      <path
        d="M22.5 18.5L25.8 21.2M23.8 19.6L24.5 23.6"
        stroke="currentColor"
        strokeWidth={strokeWidth * 0.85}
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Signature rural clinic + rolling twilight hills artwork pinned to the
 * bottom of the EdgeTriage navigation sidebar.
 */
export function SidebarClinicArtwork() {
  return (
    <div className="pointer-events-none select-none w-full overflow-hidden">
      <svg
        viewBox="0 0 240 165"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-auto block"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id="clinicGlow" cx="46%" cy="74%" r="36%">
            <stop offset="0%" stopColor="#2dd4bf" stopOpacity="0.34" />
            <stop offset="55%" stopColor="#14b8a6" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#081a28" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="farHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#123247" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0a2030" stopOpacity="0.95" />
          </linearGradient>
          <linearGradient id="midHill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e293c" />
            <stop offset="100%" stopColor="#081a28" />
          </linearGradient>
          <linearGradient id="clinicWallFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7cf5df" />
            <stop offset="100%" stopColor="#34d3b8" />
          </linearGradient>
          <linearGradient id="clinicWallSide" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#157f7a" />
            <stop offset="100%" stopColor="#0d5357" />
          </linearGradient>
        </defs>

        {/* Soft ambient cyan glow behind clinic */}
        <rect width="240" height="165" fill="url(#clinicGlow)" />

        {/* Distant rolling hill right */}
        <path
          d="M55 112 C105 64, 158 34, 240 62 L240 165 L55 165 Z"
          fill="url(#farHill)"
        />

        {/* Mid-ground hill left */}
        <path
          d="M0 90 C44 76, 84 92, 138 112 C178 126, 212 110, 240 100 L240 165 L0 165 Z"
          fill="url(#midHill)"
        />

        {/* Left silhouette trees */}
        <g fill="#081d2c">
          <path d="M12 114 L18 92 L24 114 Z" />
          <path d="M13.5 104 L18 86 L22.5 104 Z" />
          <rect x="17" y="114" width="2" height="7" />

          <path d="M31 116 L38 88 L45 116 Z" />
          <path d="M33 103 L38 82 L43 103 Z" />
          <rect x="37" y="116" width="2" height="6" />

          <circle cx="52" cy="113" r="6" />
          <circle cx="60" cy="116" r="5" />
        </g>

        {/* Right silhouette trees */}
        <g fill="#071926">
          <ellipse cx="204" cy="84" rx="14" ry="15" />
          <ellipse cx="195" cy="91" rx="9" ry="9" />
          <ellipse cx="214" cy="92" rx="10" ry="10" />
          <rect x="202.5" y="96" width="3.5" height="22" />

          <ellipse cx="229" cy="100" rx="10" ry="11" />
          <rect x="228" y="109" width="2.5" height="13" />
        </g>

        {/* Glowing Rural Medical Clinic Building */}
        <g transform="translate(69, 82)">
          {/* Right wing / side perspective wall */}
          <polygon
            points="44,16 95,21 95,46 44,46"
            fill="url(#clinicWallSide)"
          />
          {/* Right roof slope */}
          <polygon points="27,0 79,6 97,22 44,17" fill="#179b91" />
          {/* Front gable facade */}
          <polygon
            points="27,0 50,17 50,46 4,46 4,17"
            fill="url(#clinicWallFront)"
          />
          {/* Roof trim */}
          <polyline
            points="2,18 27,0 52,18"
            stroke="#9efae9"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />

          {/* Medical Cross Emblem on Front Gable */}
          <rect x="24.5" y="9" width="5" height="13" rx="1" fill="#0b3b42" />
          <rect x="20.5" y="13" width="13" height="5" rx="1" fill="#0b3b42" />

          {/* Front Door */}
          <rect x="22" y="29" width="10" height="17" rx="1.2" fill="#0a2e38" />

          {/* Front Left & Right Windows */}
          <rect x="9.5" y="26" width="7" height="7" rx="1" fill="#0d444d" />
          <rect x="37.5" y="26" width="7" height="7" rx="1" fill="#0d444d" />

          {/* Side Wing Glowing Windows */}
          <rect x="57" y="27" width="8.5" height="7" rx="1" fill="#5eead4" />
          <rect x="70.5" y="27.5" width="8.5" height="7" rx="1" fill="#5eead4" />
          <rect x="83.5" y="28" width="7" height="6.5" rx="1" fill="#5eead4" />
        </g>

        {/* Foreground dark ground hill */}
        <path
          d="M0 124 C55 128, 128 122, 185 114 C208 111, 226 113, 240 116 L240 165 L0 165 Z"
          fill="#071825"
        />

        {/* Tiny foreground bushes */}
        <g fill="#0c2a3a">
          <circle cx="71" cy="126" r="5" />
          <circle cx="78" cy="127" r="4" />
          <circle cx="164" cy="125" r="5.5" />
          <circle cx="172" cy="126" r="4" />
        </g>
      </svg>
    </div>
  );
}

/**
 * Flowing layered light-blue waves pinned along the bottom of the main canvas.
 */
export function BottomWavesBackdrop() {
  return (
    <div className="pointer-events-none select-none fixed bottom-0 left-0 right-0 z-0 overflow-hidden h-[110px] md:left-[228px]">
      <svg
        viewBox="0 0 1440 160"
        preserveAspectRatio="none"
        className="w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M0,78 C210,18 390,122 640,94 C910,64 1140,14 1440,52 L1440,160 L0,160 Z"
          className="fill-[#dceaf6]/85 dark:fill-[#0c2335]/65"
        />
        <path
          d="M0,118 C240,42 470,136 740,104 C1010,72 1210,124 1440,68 L1440,160 L0,160 Z"
          className="fill-[#cbe0f2]/75 dark:fill-[#0a1c2c]/80"
        />
      </svg>
    </div>
  );
}
