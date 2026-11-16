

import { Outlet } from "react-router-dom";
import { BottomNav } from "./BottomNav";

export function AppShell() {
  return (
    <div className="min-h-dvh bg-app-bg">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[430px] flex-col bg-app-bg text-text-primary">
        <main className="flex min-h-0 flex-1 flex-col">
          <Outlet />
        </main>

        <BottomNav />
      </div>
    </div>
  );
}
