import type { Metadata } from "next";
import { ReactNode } from "react";

import { AppShell } from "@/components/layout/AppShell";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kooj Ticketing",
  description: "Minimal event ticketing landing page",
  applicationName: "Kooj Ticketing",
  manifest: "/manifest.json",
  themeColor: "#0f172a",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-192.png",
    shortcut: "/icons/icon-192.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ServiceWorkerRegistration />
        <AppShell>
          {children}
          <Toaster />
        </AppShell>
      </body>
    </html>
  );
}
