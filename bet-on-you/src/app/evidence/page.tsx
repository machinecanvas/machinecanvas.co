import type { Metadata } from "next";
import { Evidence } from "@/components/ritual/evidence";
import { PracticeTabs } from "@/components/shell/tabs";

export const metadata: Metadata = { title: "Evidence" };

export default function EvidencePage() {
  return <><PracticeTabs /><Evidence /></>;
}
