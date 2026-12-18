import { useId } from 'react';

interface SuperMusicLogoProps {
  size?: number;
  className?: string;
}

/**
 * Brand logo mark: crimson music play-disc topped with a tilted 3-peak gold
 * crown on the upper-right edge. Automatically simplifies fine strokes at
 * small sizes (<= 24px) for crisp rendering inside toolbars, pills & headers.
 */
export function SuperMusicLogo({
  size = 24,
  className = '',
}: SuperMusicLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const discBgId = `smDiscBg_${uid}`;
  const discRimId = `smDiscRim_${uid}`;
  const crownGoldId = `smCrownGold_${uid}`;
  const crownBandId = `smCrownBand_${uid}`;

  const compact = size <= 24;
  const arcWidth = compact ? 5.8 : 4.5;
  const triScale = compact ? 1.12 : 1;
  const crownScale = compact ? 1.12 : 1;
  const haloWidth = compact ? 5.2 : 4.0;
  const cx = compact ? 54 : 55;
  const cy = 73;
  const r = compact ? 48 : 49;
  const crownX = compact ? 87 : 88;
  const crownY = compact ? 31 : 30;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={discBgId} cx="35%" cy="28%" r="78%">
          <stop offset="0%" stopColor="#FF3B5C" />
          <stop offset="48%" stopColor="#E5092F" />
          <stop offset="100%" stopColor="#8C001A" />
        </radialGradient>
        <linearGradient
          id={discRimId}
          x1="16"
          y1="24"
          x2="96"
          y2="118"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FF94A8" stopOpacity="0.78" />
          <stop offset="55%" stopColor="#FF1E42" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#4A000D" stopOpacity="0.68" />
        </linearGradient>
        <linearGradient
          id={crownGoldId}
          x1="-22"
          y1="-22"
          x2="22"
          y2="18"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFF5A8" />
          <stop offset="45%" stopColor="#FFC107" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient
          id={crownBandId}
          x1="-18"
          y1="8"
          x2="18"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      <circle cx={cx} cy={cy} r={r} fill={`url(#${discBgId})`} />
      <circle
        cx={cx}
        cy={cy}
        r={r - 1.4}
        stroke={`url(#${discRimId})`}
        strokeWidth="2.4"
      />

      {!compact && (
        <circle
          cx={cx}
          cy={cy}
          r={40}
          stroke="#FFFFFF"
          strokeOpacity="0.11"
          strokeWidth="1.3"
        />
      )}

      <g
        transform={`translate(${cx - 58} ${cy - 70})`}
        stroke="#FFFFFF"
        strokeWidth={arcWidth}
        strokeLinecap="round"
      >
        <path
          d="M 80.2 47.2 A 31.8 31.8 0 1 0 89.5 73.2"
          strokeOpacity="0.96"
        />
        <path
          d="M 85.4 86.2 A 31.8 31.8 0 0 1 64.8 100.9"
          strokeOpacity="0.88"
        />
      </g>

      <g
        transform={`translate(${cx} ${cy}) scale(${triScale}) translate(-58 -70)`}
      >
        <path
          d="M 49.5 53.6 C 49.5 51.2 52.1 49.7 54.2 50.9 L 76.2 64.1 C 78.3 65.4 78.3 68.4 76.2 69.7 L 54.2 82.9 C 52.1 84.1 49.5 82.6 49.5 80.2 Z"
          fill="#FFFFFF"
        />
      </g>

      <g
        transform={`translate(${crownX} ${crownY}) rotate(26) scale(${crownScale})`}
      >
        <path
          d="M -19.5 11 L -22 -7.5 L -8.5 1 L 0 -16.5 L 8.5 1 L 22 -7.5 L 19.5 11 Z"
          fill="#2B080F"
          stroke="#2B080F"
          strokeWidth={haloWidth}
          strokeLinejoin="round"
        />
        <path
          d="M -19.5 11 L -22 -7.5 L -8.5 1 L 0 -16.5 L 8.5 1 L 22 -7.5 L 19.5 11 Z"
          fill={`url(#${crownGoldId})`}
          stroke="#FFF7C2"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <rect
          x="-20"
          y="9.8"
          width="40"
          height="5.4"
          rx="2.7"
          fill={`url(#${crownBandId})`}
          stroke="#2B080F"
          strokeWidth="1.6"
        />
        {!compact && (
          <>
            <circle
              cx="-22"
              cy="-9.2"
              r="2.6"
              fill="#FFF7C2"
              stroke="#2B080F"
              strokeWidth="1.15"
            />
            <circle
              cx="0"
              cy="-18"
              r="3.1"
              fill="#FFF7C2"
              stroke="#2B080F"
              strokeWidth="1.15"
            />
            <circle
              cx="22"
              cy="-9.2"
              r="2.6"
              fill="#FFF7C2"
              stroke="#2B080F"
              strokeWidth="1.15"
            />
            <circle
              cx="0"
              cy="2.5"
              r="2.5"
              fill="#E5092F"
              stroke="#FFF7C2"
              strokeWidth="0.9"
            />
          </>
        )}
      </g>
    </svg>
  );
}
