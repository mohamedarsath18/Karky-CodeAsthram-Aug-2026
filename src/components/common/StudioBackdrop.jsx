import React from 'react';

/**
 * Full-canvas architectural topographic wave terrain.
 * Renders disciplined multi-plane tonal silk waves and fine contour wave lines
 * without distracting clipart shapes, preserving calm contrast behind blocks.
 */
export default function StudioBackdrop({ currentLanguage = 'python' }) {
  return (
    <div
      className={`studio-backdrop studio-backdrop--${currentLanguage}`}
      aria-hidden="true"
    >
      <svg
        className="studio-backdrop-svg"
        viewBox="0 0 1600 1000"
        preserveAspectRatio="none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="arch-wave-band-a" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" className="studio-wave-stop-1" stopOpacity="0.09" />
            <stop offset="55%" className="studio-wave-stop-2" stopOpacity="0.07" />
            <stop offset="100%" className="studio-wave-stop-3" stopOpacity="0.09" />
          </linearGradient>

          <linearGradient id="arch-wave-band-b" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" className="studio-wave-stop-4" stopOpacity="0.07" />
            <stop offset="60%" className="studio-wave-stop-1" stopOpacity="0.10" />
            <stop offset="100%" className="studio-wave-stop-2" stopOpacity="0.08" />
          </linearGradient>

          <linearGradient id="arch-wave-band-c" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" className="studio-wave-stop-1" stopOpacity="0.12" />
            <stop offset="50%" className="studio-wave-stop-2" stopOpacity="0.09" />
            <stop offset="100%" className="studio-wave-stop-3" stopOpacity="0.08" />
          </linearGradient>
        </defs>

        {/* Subtle Topographic Silk Wave Ribbons (upper atmosphere) */}
        <path
          className="backdrop-wave-slow"
          d="M -80 120 C 260 40, 560 220, 910 125 C 1220 42, 1420 190, 1680 95 L 1680 230 C 1410 315, 1210 170, 900 245 C 550 330, 250 150, -80 225 Z"
          fill="url(#arch-wave-band-a)"
        />
        <path
          className="studio-wave-stroke-1"
          d="M -80 152 C 260 72, 560 252, 910 157 C 1220 74, 1420 222, 1680 127"
          strokeOpacity="0.16"
          strokeWidth="1.25"
        />

        {/* Mid-Horizon Precision Contour Hairlines */}
        <path
          className="studio-wave-stroke-2"
          d="M -60 560 C 240 480, 520 630, 840 545 C 1150 462, 1380 590, 1660 505"
          strokeOpacity="0.13"
          strokeWidth="1.15"
        />
        <path
          className="studio-wave-stroke-1"
          d="M -60 592 C 240 512, 520 662, 840 577 C 1150 494, 1380 622, 1660 537"
          strokeOpacity="0.09"
          strokeWidth="1"
        />

        {/* Lower Architectural Wave Strata (layered tonal depth) */}
        <path
          className="backdrop-wave-back"
          d="M -80 675 C 240 575, 535 765, 870 650 C 1190 540, 1405 685, 1680 580 L 1680 1040 L -80 1040 Z"
          fill="url(#arch-wave-band-b)"
        />
        <path
          className="studio-wave-stroke-1"
          d="M -80 675 C 240 575, 535 765, 870 650 C 1190 540, 1405 685, 1680 580"
          strokeOpacity="0.22"
          strokeWidth="1.35"
        />

        <path
          className="backdrop-wave-mid"
          d="M -80 760 C 260 848, 560 665, 915 762 C 1235 848, 1420 682, 1680 755 L 1680 1040 L -80 1040 Z"
          fill="url(#arch-wave-band-c)"
        />
        <path
          className="studio-wave-stroke-2"
          d="M -80 760 C 260 848, 560 665, 915 762 C 1235 848, 1420 682, 1680 755"
          strokeOpacity="0.24"
          strokeWidth="1.35"
        />

        <path
          className="backdrop-wave-front"
          d="M -80 855 C 260 785, 575 935, 935 845 C 1245 768, 1435 892, 1680 825 L 1680 1040 L -80 1040 Z"
          fill="url(#arch-wave-band-a)"
        />
        <path
          className="studio-wave-stroke-3"
          d="M -80 855 C 260 785, 575 935, 935 845 C 1245 768, 1435 892, 1680 825"
          strokeOpacity="0.20"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}
