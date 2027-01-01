import type { Metadata } from "next";
import { FormGuide } from "@/components/board/form-guide";
import { PageHeader } from "@/components/shell/page-header";
import { WinsTabs } from "@/components/shell/tabs";

export const metadata: Metadata = { title: "Progress" };

export default function FormPage() {
  return (
    <>
      <WinsTabs />
      <PageHeader title="How you're doing" />
      <FormGuide />
    </>
  );
}
