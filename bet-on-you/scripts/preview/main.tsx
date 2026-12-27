import { createRoot } from "react-dom/client";
import { AppProvider } from "@/components/shell/app-provider";
import { AppShell } from "@/components/shell/app-shell";
import Daydream from "@/app/daydream/page";
import Evidence from "@/app/evidence/page";
import Form from "@/app/form/page";
import Live from "@/app/live/page";
import Slip from "@/app/page";
import Me from "@/app/me/page";
import Move from "@/app/move/page";
import People from "@/app/people/page";
import Plus from "@/app/plus/page";
import Payouts from "@/app/payouts/page";
import Ritual from "@/app/ritual/page";
import Settings from "@/app/settings/page";
import Setup from "@/app/setup/page";
import Week from "@/app/week/page";
import { usePathname } from "./next";

const SCREENS: Record<string, () => React.ReactNode> = {
  "/daydream": Daydream, "/evidence": Evidence, "/form": Form, "/live": Live, "/me": Me, "/people": People, "/move": Move, "/payouts": Payouts, "/plus": Plus, "/ritual": Ritual, "/settings": Settings, "/setup": Setup, "/week": Week,
};

function Preview() {
  const path = usePathname();
  const Screen = SCREENS[path] ?? Slip;
  return <AppProvider><AppShell><Screen key={path} /></AppShell></AppProvider>;
}

createRoot(document.getElementById("root")!).render(<Preview />);
