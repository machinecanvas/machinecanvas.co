import type { Metadata } from "next";
import { PracticeTabs } from "@/components/ritual/practice-tabs";
import { RitualFlow } from "@/components/ritual/ritual-flow";

export const metadata: Metadata = { title: "Water ritual" };

export default function RitualPage() {
  return <><PracticeTabs /><RitualFlow /></>;
}
