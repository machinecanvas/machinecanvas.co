import type { Metadata } from "next";
import { LiveMode } from "@/components/live/live-mode";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Live" };

export default function LivePage() {
  return (
    <>
      <PageHeader title="Live mode" />
      <LiveMode />
    </>
  );
}
