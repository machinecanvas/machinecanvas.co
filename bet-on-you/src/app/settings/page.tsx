import type { Metadata } from "next";
import { SettingsPanel } from "@/components/setup/settings-panel";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" />
      <SettingsPanel />
    </>
  );
}
