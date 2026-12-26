import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/components/shell/app-provider";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Bet On You", template: "%s · Bet On You" },
  description: "Set a goal, get today's legs, land them and collect the rewards you chose.",
};

export const viewport: Viewport = {
  themeColor: "#067a43",
  colorScheme: "light",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className="antialiased">
      <body className="min-h-dvh pt-[env(safe-area-inset-top)]">
        {/* Sits behind the iPhone's clock and battery, so they stay readable on every screen. */}
        <div className="fixed inset-x-0 top-0 z-[60] h-[env(safe-area-inset-top)] bg-slip" aria-hidden />
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
