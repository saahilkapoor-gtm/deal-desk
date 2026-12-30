import { ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { UserButton } from "@clerk/react";

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-14 border-b border-border flex items-center justify-between px-6 bg-card shrink-0">
          <h2 className="text-sm font-medium text-muted-foreground truncate">Mission Control</h2>
          <div className="flex items-center gap-4">
            <UserButton />
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="mx-auto max-w-6xl w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
