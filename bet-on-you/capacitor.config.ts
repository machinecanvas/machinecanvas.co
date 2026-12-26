import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  // Fixed for good once the app is first uploaded to App Store Connect.
  appId: "com.machinecanvas.betonyou",
  appName: "Bet On You",
  webDir: "out",
  ios: { backgroundColor: "#067a43" },
  plugins: { SystemBars: { style: "DARK" } },
};

export default config;
