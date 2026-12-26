import type { Metadata } from "next";
import { FormGuide } from "@/components/board/form-guide";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Form" };

export default function FormPage() {
  return (
    <>
      <PageHeader title="Form guide" />
      <FormGuide />
    </>
  );
}
