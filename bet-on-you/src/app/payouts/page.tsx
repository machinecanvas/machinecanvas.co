import type { Metadata } from "next";
import { PayoutList } from "@/components/payouts/ticket";
import { PageHeader } from "@/components/shell/page-header";

export const metadata: Metadata = { title: "Payouts" };

export default function PayoutsPage() {
  return (
    <>
      <PageHeader title="Payouts">You set these and you earned them. Collect one when you&apos;re ready to enjoy it.</PageHeader>
      <PayoutList />
    </>
  );
}
