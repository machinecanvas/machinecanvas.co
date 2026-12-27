import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { LiveMode } from "@/components/live/live-mode";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Live" };

export default function LivePage() {
  return (
    <>
      <Link href="/" className="-mt-2 mb-2 inline-flex min-h-11 items-center gap-2 font-bold text-hot"><ArrowLeft className="size-5" aria-hidden />Today</Link>
      <PageHeader title="Live mode" />
      <LiveMode />
    </>
  );
}
