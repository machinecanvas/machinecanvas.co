import type { Metadata } from "next";
import { RitualFlow } from "@/components/ritual/ritual-flow";

export const metadata: Metadata = { title: "Water ritual" };

export default function RitualPage() {
  return <RitualFlow />;
}
