interface AppLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

/** Heavy dumbbell mark, centered with room for the pump animation. */
export function AppLogo({
  size = 28,
  className = "",
  animated = false,
}: AppLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <g className={animated ? "pump-dumbbell" : undefined}>
        <g transform="rotate(-35 40 40)">
          {/* Short bar with thick, heavy plates on each end. */}
          <rect x="17" y="35" width="46" height="10" rx="3" fill="currentColor" />
          <rect x="12" y="23" width="13" height="34" rx="4" fill="currentColor" />
          <rect x="5" y="29" width="9" height="22" rx="3" fill="currentColor" />
          <rect x="55" y="23" width="13" height="34" rx="4" fill="currentColor" />
          <rect x="66" y="29" width="9" height="22" rx="3" fill="currentColor" />
          <path
            d="M17 28V52M63 28V52"
            stroke="#080909"
            strokeOpacity=".22"
            strokeWidth="1.8"
          />
        </g>
      </g>
    </svg>
  );
}
