interface BeanAvatarSvgProps {
  color: string;
  size?: number;
  dimmed?: boolean;
  className?: string;
}

export function BeanAvatarSvg({
  color,
  size = 96,
  dimmed = false,
  className = '',
}: BeanAvatarSvgProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-36 -38 72 72"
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
    </svg>
  );
}
