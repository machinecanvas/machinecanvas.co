import type { Metadata } from "next";
import { AccaBoard } from "@/components/board/acca-board";
import { Milestones } from "@/components/board/milestones";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Week" };

export default function WeekPage() {
  return (
    <>
      <PageHeader title="This week">Land enough days for the big one. Part-landed days don&apos;t count here, but they keep your streak alive.</PageHeader>
      <div className="grid gap-5"><AccaBoard large /><Milestones /></div>
    </>
  );
}
