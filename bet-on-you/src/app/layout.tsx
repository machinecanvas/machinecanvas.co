import type { Metadata, Viewport } from "next";
import { AppProvider } from "@/components/shell/app-provider";
import { AppShell } from "@/components/shell/app-shell";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Bet On You", template: "%s · Bet On You" },
  description: "Set a goal, get today's legs, land them and collect the rewards you chose.",
};

export const viewport: Viewport = {
  themeColor: "#0a1613",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="dark antialiased">
      <body className="min-h-dvh">
        <AppProvider>
          <AppShell>{children}</AppShell>
        </AppProvider>
      </body>
    </html>
  );
}
