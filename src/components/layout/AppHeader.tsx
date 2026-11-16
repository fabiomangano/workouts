export function AppHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 flex items-center px-5 pt-[calc(20px+env(safe-area-inset-top))]">
      <span className="text-lg font-bold tracking-tight">
        Workouts
      </span>
    </header>
  );
}