import { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="border-b">
        <div className="container flex items-center justify-between py-4">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-md bg-primary/10" aria-hidden />
            <div>
              <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Kooj</p>
              <p className="text-xl font-bold leading-tight">Ticketing</p>
            </div>
          </div>
          <nav className="flex items-center gap-3 text-sm text-muted-foreground" aria-label="Primary">
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
              Dashboard
            </Button>
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex">
              Events
            </Button>
            <Button variant="default" size="sm">
              Sign in
            </Button>
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <div className="container py-10">
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>UI foundation</CardTitle>
              <CardDescription>Reusable components and layout for upcoming features.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">
              Placeholder navigation and shell ready for product screens.
            </CardContent>
          </Card>
          {children}
        </div>
      </main>
      <footer className="border-t py-4">
        <div className="container text-sm text-muted-foreground">Building better events with Kooj Ticketing.</div>
      </footer>
    </div>
  );
}
