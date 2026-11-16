
import { Outlet } from "react-router-dom";

import { AppHeader } from "./AppHeader";
import { BottomNav } from "./BottomNav";

export function AppShell() {
  return (
    <div className="min-h-dvh bg-app-bg">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-107.5 flex-col bg-app-bg text-text-primary">
        <AppHeader />

        <main className="flex min-h-0 flex-1 flex-col">
          <Outlet />
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
