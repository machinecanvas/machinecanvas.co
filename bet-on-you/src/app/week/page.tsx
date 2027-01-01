import type { Metadata } from "next";
import { AccaBoard } from "@/components/board/acca-board";
import { Diary } from "@/components/board/diary";
import { Milestones } from "@/components/board/milestones";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Diary" };

export default function WeekPage() {
  return (
    <>
      <PageHeader title="Your diary">Every step between here and your dream, day by day.</PageHeader>
      <div className="grid gap-5"><Diary /><AccaBoard large /><Milestones /></div>
    </>
  );
}
