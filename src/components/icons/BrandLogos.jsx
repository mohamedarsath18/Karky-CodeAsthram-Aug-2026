import React from 'react';

/**
 * Vector SVG CodeAsthram brand lockup:
 * - Split SVG code emblem (`</>` chevrons + twin nodes + CODE wordmark) wrapped inside
 *   a 3D `.brand-code-coin` stage that executes a smooth horizontal flip on hover.
 * - Ultra-subtle continuous edge spark traveling along chevron perimeter edges.
 */
export function CodeAsthramLogo() {
  return (
    <span className="brand-codeasthram-wrap">
      <span className="brand-code-coin" aria-hidden="true">
        <svg
          viewBox="0 0 64 56"
          className="brand-code-mark-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="ca-spark-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B5BDB" />
              <stop offset="50%" stopColor="#34D5C4" />
              <stop offset="100%" stopColor="#60A5FA" />
            </linearGradient>
          </defs>
          {/* Left chevron `<` layered geometric strokes */}
          <path
            d="M27 7L8 18.5L26 29.5"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27 14L15 21L26 27.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />
          {/* Right chevron `>` layered geometric strokes */}
          <path
            d="M36 16.5L54 27.5L36 38.5"
            stroke="currentColor"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M36 22.5L46 28.5L36 34.5"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.72"
          />
          {/* Top-right & bottom-left orbital nodes */}
          <circle cx="40.5" cy="9.5" r="4.2" fill="currentColor" />
          <circle cx="23.5" cy="35.5" r="4.2" fill="currentColor" />
          {/* Subtle continuous perimeter edge spark */}
          <path
            className="logo-edge-spark"
            d="M27 7L8 18.5L26 29.5 M36 16.5L54 27.5L36 38.5"
            stroke="url(#ca-spark-grad)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Crisp CODE micro lettering matching exact brand mark */}
          <text
            x="31.5"
            y="52"
            textAnchor="middle"
            fill="currentColor"
            fontSize="10.5"
            fontWeight="900"
            letterSpacing="3.4"
            fontFamily="var(--font-sans, system-ui, sans-serif)"
          >
            CODE
          </text>
        </svg>
      </span>

      <svg
        viewBox="0 0 184 36"
        className="brand-asthram-wordmark"
        fill="none"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="ca-word-spark" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#3B5BDB" stopOpacity="0" />
            <stop offset="50%" stopColor="#34D5C4" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
          </linearGradient>
        </defs>
        <text
          x="2"
          y="27"
          fill="currentColor"
          fontSize="24"
          fontWeight="800"
          letterSpacing="1.8"
          fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
        >
          ASTHRAM
        </text>
        <line
          className="logo-word-spark-line"
          x1="4"
          y1="32"
          x2="174"
          y2="32"
          stroke="url(#ca-word-spark)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

/**
 * Vector SVG Karky Academy badge with clean dark/light theme adaptation
 * and a slow orbital perimeter spark around its circular monogram.
 */
export function KarkyAcademyLogo() {
  return (
    <span className="brand-karky-wrap">
      <svg
        viewBox="0 0 182 36"
        className="brand-karky-svg"
        fill="none"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="kta-ring-spark" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#60A5FA" />
            <stop offset="50%" stopColor="#34D5C4" />
            <stop offset="100%" stopColor="#818CF8" />
          </linearGradient>
        </defs>
        {/* Navy emblem disc */}
        <circle cx="18" cy="18" r="14.5" className="kta-disc-bg" />
        {/* Monogram inside circle (`j`/`k` stem + horizontal loop) */}
        <path
          d="M14.5 9.5V22.5L11 26.5"
          stroke="#FFFFFF"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20.5" cy="17.5" r="5.3" stroke="#FFFFFF" strokeWidth="1.7" />
        <line x1="15.2" y1="17.5" x2="25.8" y2="17.5" stroke="#FFFFFF" strokeWidth="1.7" />
        {/* Subtle continuous orbital spark around the circular crest */}
        <circle
          className="kta-edge-spark"
          cx="18"
          cy="18"
          r="14.8"
          stroke="url(#kta-ring-spark)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <text
          x="40"
          y="23"
          fill="currentColor"
          fontSize="14.5"
          fontWeight="600"
          letterSpacing="1.6"
          fontFamily="'Plus Jakarta Sans', 'Inter', system-ui, sans-serif"
        >
          karky academy
        </text>
      </svg>
    </span>
  );
}
