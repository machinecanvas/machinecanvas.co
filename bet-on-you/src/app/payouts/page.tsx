import type { Metadata } from "next";
import { PayoutList } from "@/components/payouts/ticket";
import { Trophies } from "@/components/goal/finish-goal";
import { PageHeader } from "@/components/shell/page-header";
import { WinsTabs } from "@/components/shell/tabs";

export const metadata: Metadata = { title: "Wins" };

export default function PayoutsPage() {
  return (
    <>
      <WinsTabs />
      <PageHeader title="Your wins">You set these and you earned them. Collect one when you&apos;re ready to enjoy it.</PageHeader>
      <Trophies />
      <PayoutList />
    </>
  );
}
