import type { HatId } from '@apa-ashche/shared';

interface BeanAvatarSvgProps {
  color: string;
  hat?: HatId;
  size?: number;
  dimmed?: boolean;
  className?: string;
}

function HatSvgLayer({ hat }: { hat: HatId }) {
  switch (hat) {
    case 'press_badge':
      return (
        <g>
          {/* Strap band */}
          <rect
            x="-16"
            y="-28"
            width="32"
            height="8"
            rx="3"
            fill="#0284c7"
            stroke="#090d16"
            strokeWidth="2.8"
          />
          {/* White press card */}
          <rect
            x="-13"
            y="-39"
            width="26"
            height="14"
            rx="3"
            fill="#f8fafc"
            stroke="#090d16"
            strokeWidth="2.8"
          />
          <rect x="-10" y="-36" width="20" height="8" rx="1.5" fill="#0ea5e9" />
          <text
            x="0"
            y="-29.5"
            textAnchor="middle"
            fill="#ffffff"
            fontFamily="Space Mono, monospace"
            fontSize="6"
            fontWeight="700"
          >
            PRESS
          </text>
        </g>
      );
    case 'police_cap':
      return (
        <g>
          {/* Navy crown */}
          <path
            d="M -18 -24 L -14 -39 L 14 -39 L 18 -24 Z"
            fill="#1e3a8a"
            stroke="#090d16"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Red band */}
          <rect
            x="-17"
            y="-27"
            width="34"
            height="5"
            fill="#ef4444"
            stroke="#090d16"
            strokeWidth="2.2"
          />
          {/* Visor brim */}
          <rect
            x="-4"
            y="-23"
            width="25"
            height="5"
            rx="2.5"
            fill="#0f172a"
            stroke="#090d16"
            strokeWidth="2.4"
          />
          {/* Gold emblem */}
          <circle
            cx="0"
            cy="-33"
            r="3.2"
            fill="#facc15"
            stroke="#090d16"
            strokeWidth="1.6"
          />
        </g>
      );
    case 'student_headband':
      return (
        <g>
          {/* Flowing trailing tails */}
          <path
            d="M -16 -24 L -29 -28 L -27 -21 L -16 -19 Z"
            fill="#10b981"
            stroke="#090d16"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          {/* Emerald headband with red center dot */}
          <rect
            x="-18"
            y="-26"
            width="36"
            height="8"
            rx="3"
            fill="#10b981"
            stroke="#090d16"
            strokeWidth="2.8"
          />
          <circle
            cx="4"
            cy="-22"
            r="3.2"
            fill="#ef4444"
            stroke="#090d16"
            strokeWidth="1.5"
          />
        </g>
      );
    case 'panjabi_cap':
      return (
        <g>
          {/* White rounded tuppi */}
          <path
            d="M -17 -24 C -17 -39, 17 -39, 17 -24 Z"
            fill="#f8fafc"
            stroke="#090d16"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Subtle decorative embroidery stitch line */}
          <line
            x1="-14"
            y1="-28"
            x2="14"
            y2="-28"
            stroke="#94a3b8"
            strokeWidth="2"
            strokeDasharray="3 2"
          />
          <line
            x1="-10"
            y1="-33"
            x2="10"
            y2="-33"
            stroke="#cbd5e1"
            strokeWidth="1.8"
            strokeDasharray="2 2"
          />
        </g>
      );
    case 'neta_shades':
      return (
        <g>
          {/* Dark VIP sunglasses sitting over visor */}
          <rect
            x="-18"
            y="-14"
            width="16"
            height="3.2"
            fill="#090d16"
          />
          <rect
            x="-2"
            y="-18"
            width="12"
            height="10"
            rx="2.5"
            fill="#090d16"
            stroke="#f59e0b"
            strokeWidth="1.8"
          />
          <rect
            x="11"
            y="-18"
            width="12"
            height="10"
            rx="2.5"
            fill="#090d16"
            stroke="#f59e0b"
            strokeWidth="1.8"
          />
          <rect x="9" y="-15" width="3" height="2.6" fill="#f59e0b" />
          {/* Cool diagonal glint */}
          <line x1="1" y1="-16" x2="5" y2="-11" stroke="#64748b" strokeWidth="1.6" />
          <line x1="14" y1="-16" x2="18" y2="-11" stroke="#64748b" strokeWidth="1.6" />
        </g>
      );
    default:
      return null;
  }
}

export function BeanAvatarSvg({
  color,
  hat = 'none',
  size = 96,
  dimmed = false,
  className = '',
}: BeanAvatarSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-36 -46 72 80"
      className={className}
      style={{ opacity: dimmed ? 0.5 : 1 }}
      aria-hidden="true"
    >
      {/* Drop shadow */}
      <ellipse cx="0" cy="24" rx="22" ry="7" fill="#090d16" fillOpacity="0.35" />
      {/* Backpack */}
      <rect
        x="-26"
        y="-12"
        width="12"
        height="26"
        rx="6"
        fill={color}
        stroke="#090d16"
        strokeWidth="3.2"
      />
      {/* Main rounded bean body */}
      <rect
        x="-18"
        y="-28"
        width="36"
        height="48"
        rx="18"
        fill={color}
        stroke="#090d16"
        strokeWidth="3.2"
      />
      {/* Feet nubs */}
      <rect
        x="-15"
        y="14"
        width="12"
        height="10"
        rx="5"
        fill={color}
        stroke="#090d16"
        strokeWidth="3.2"
      />
      <rect
        x="3"
        y="14"
        width="12"
        height="10"
        rx="5"
        fill={color}
        stroke="#090d16"
        strokeWidth="3.2"
      />
      {/* Visor */}
      <rect
        x="-1"
        y="-18"
        width="22"
        height="14"
        rx="7"
        fill="#7dd3fc"
        stroke="#090d16"
        strokeWidth="3.2"
      />
      {/* Visor glint */}
      <rect x="5" y="-15" width="10" height="4" rx="2" fill="#e0f2fe" />
      {hat !== 'none' && <HatSvgLayer hat={hat} />}
    </svg>
  );
}
