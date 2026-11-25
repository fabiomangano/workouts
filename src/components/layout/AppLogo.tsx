interface AppLogoProps {
  size?: number;
  className?: string;
  animated?: boolean;
}

export function AppLogo({
  size = 28,
  className = "",
  animated = false,
}: AppLogoProps) {
  return (
    <img
      src="/workouts-mark.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={`${className}${animated ? " pump-logo" : ""}`}
    />
  );
}
