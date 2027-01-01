import type { Metadata } from "next";
import { Daydream } from "@/components/ritual/daydream";
import { PracticeTabs } from "@/components/shell/tabs";

export const metadata: Metadata = { title: "Daydream" };

export default function DaydreamPage() {
  return <><PracticeTabs /><Daydream /></>;
}
