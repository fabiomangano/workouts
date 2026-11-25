interface AppLogoProps {
  size?: number;
  className?: string;
}

export function AppLogo({
  size = 28,
  className = "",
}: AppLogoProps) {
  return (
    <img
      src="/workouts-mark.svg"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      className={className}
    />
  );
}
