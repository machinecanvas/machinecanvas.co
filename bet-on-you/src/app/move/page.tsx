import type { Metadata } from "next";
import { MakeMove } from "@/components/ritual/make-move";
import { PracticeTabs } from "@/components/ritual/practice-tabs";

export const metadata: Metadata = { title: "Make your move" };

export default function MovePage() {
  return <><PracticeTabs /><MakeMove /></>;
}
