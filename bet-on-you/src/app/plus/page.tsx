import { Check } from "lucide-react";
import type { Metadata } from "next";
import { Drip } from "@/components/drip/drip";
import { PageHeader } from "@/components/shell/page-header";
import { FREE, PLUS, PRICES } from "@/lib/plus";

export const metadata: Metadata = { title: "Plus" };

const List = ({ items }: { items: string[] }) => (
  <ul className="mt-4 grid gap-3">
    {items.map((x) => <li key={x} className="flex gap-3 leading-tight"><Check className="size-5 shrink-0" aria-hidden />{x}</li>)}
  </ul>
);

export default function PlusPage() {
  return (
    <>
      <PageHeader title="Free, or a bit more">Everything you need to chase one dream is free. Plus is for when you want more.</PageHeader>
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="text-4xl">Free</h2>
          <List items={FREE} />
        </section>
        <section className="panel-slip p-5 text-slip-ink">
          <Drip mood="cheer" hat="crown" className="float-right w-20" />
          <h2 className="text-4xl">Plus</h2>
          <p className="mt-1">Everything in Free, and:</p>
          <List items={PLUS} />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {PRICES.map((p) => (
              <li key={p.id} className="rounded-xl bg-felt p-4 text-chalk">
                <span className="font-bold">{p.name}</span>
                <span className="block font-heading text-4xl leading-tight">{p.price}</span>
                <span className="block text-sm">{p.note}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="panel mt-5 p-5">
        <h2 className="text-3xl">AI Mentor <span className="ml-1 inline-block rounded-lg bg-pop px-2 py-0.5 align-middle font-sans text-sm font-bold">Coming later</span></h2>
        <p className="mt-2 max-w-[60ch]">Someone to talk to when it gets hard. Switch it on and it listens, answers out loud and helps you through the task. An optional monthly extra with a free taster, and you&apos;ll never need it to use the rest.</p>
      </section>
      <p className="mt-5 text-chalk-dim" role="note">Plus isn&apos;t on sale yet, and nothing is locked while we test. These prices could change.</p>
    </>
  );
}
