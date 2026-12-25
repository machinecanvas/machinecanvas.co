"use client";

import { Choice } from "@/components/choice";
import { RewardIcon } from "@/components/reward-icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { rewardClash } from "@/lib/ai/reward-check";
import { REWARD_ICONS, type RewardIconName, type Rewards, type Rules, type Tier } from "@/lib/types";
import { cn } from "@/lib/utils";

const TIERS: { tier: Tier; title: string; hint: string; placeholder: string; optional?: boolean }[] = [
  { tier: "daily", title: "Daily payout", hint: "For landing the day.", placeholder: "A joint, a beer, an hour of gaming" },
  { tier: "cashout", title: "Daily cash-out", hint: "For a day that only partly lands.", placeholder: "A fancy coffee", optional: true },
  { tier: "weekly", title: "Weekly accumulator", hint: "The big one.", placeholder: "Friday takeaway" },
  { tier: "weeklyPartial", title: "Weekly cash-out", hint: "For a decent week that fell short.", placeholder: "Film night", optional: true },
];

const GUESS: [RegExp, RewardIconName][] = [
  [/joint|weed|spliff|smoke|cbd/i, "leaf"], [/beer|pint|lager|drink/i, "beer"], [/wine|cocktail|gin/i, "wine"],
  [/takeaway|pizza|burger|curry|kebab|chinese|food/i, "pizza"], [/gam(e|ing)|xbox|playstation|switch/i, "game"],
  [/tv|film|movie|netflix|episode/i, "tv"], [/coffee|tea|latte/i, "coffee"], [/cake|chocolate|dessert|ice cream|sweet/i, "cake"],
  [/bath|spa|massage|lie-in|nap/i, "bath"], [/buy|shop|clothes|trainers/i, "shop"], [/gig|music|album|concert/i, "music"],
];

export const rewardsAreValid = (r: Rewards) => !!r.daily.name.trim() && !!r.weekly.name.trim();

export function RewardEditor({ goals, rewards, rules, onRewards, onRules }: {
  goals: string[];
  rewards: Rewards;
  rules: Rules;
  onRewards: (r: Rewards) => void;
  onRules: (r: Rules) => void;
}) {
  const ruleFor: Record<Tier, React.ReactNode> = {
    daily: <Choice label="Legs needed for the daily payout" value={rules.dailyPct} onChange={(dailyPct) => onRules({ ...rules, dailyPct })}
      options={[{ value: 100, label: "Every leg" }, { value: 80, label: "80%" }, { value: 60, label: "60%" }]} />,
    cashout: <Choice label="Legs needed for the daily cash-out" value={rules.cashoutPct} onChange={(cashoutPct) => onRules({ ...rules, cashoutPct })}
      options={[{ value: 50, label: "Half the legs" }, { value: 25, label: "A quarter" }]} />,
    weekly: <Choice label="Days needed for the weekly accumulator" value={rules.weeklyDays}
      onChange={(weeklyDays) => onRules({ ...rules, weeklyDays, weeklyPartialDays: Math.min(rules.weeklyPartialDays, weeklyDays - 1) })}
      options={[4, 5, 6, 7].map((n) => ({ value: n, label: `${n} days` }))} />,
    weeklyPartial: <Choice label="Days needed for the weekly cash-out" value={rules.weeklyPartialDays} onChange={(weeklyPartialDays) => onRules({ ...rules, weeklyPartialDays })}
      options={[2, 3, 4, 5, 6].filter((n) => n < rules.weeklyDays).map((n) => ({ value: n, label: `${n} days` }))} />,
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {TIERS.map(({ tier, title, hint, placeholder, optional }) => {
        const reward = rewards[tier];
        const set = (p: Partial<typeof reward>) => onRewards({ ...rewards, [tier]: { ...reward, ...p } });
        const clash = goals.map((g) => rewardClash(g, reward.name)).find(Boolean);
        return (
          <section key={tier} className="rounded-xl bg-felt p-5">
            <Label htmlFor={`reward-${tier}`} className="font-heading text-3xl leading-none font-extrabold">{title}</Label>
            <p className="mt-1 text-chalk-dim">{hint}{optional && " Optional."}</p>
            <div className="mt-3 flex gap-2">
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-slip text-slip-ink"><RewardIcon name={reward.icon} className="size-6" /></span>
              <Input id={`reward-${tier}`} value={reward.name} maxLength={40} placeholder={placeholder}
                onChange={(e) => {
                  const name = e.target.value;
                  const icon = GUESS.find(([re]) => re.test(name))?.[1];
                  set({ name, ...(icon && { icon }) });
                }} />
            </div>
            <div className="mt-2 grid grid-cols-6 gap-1" role="group" aria-label={`Icon for ${title}`}>
              {REWARD_ICONS.map((icon) => (
                <button key={icon} type="button" aria-label={icon} aria-pressed={reward.icon === icon} onClick={() => set({ icon })}
                  className={cn("grid h-11 place-items-center rounded-md", reward.icon === icon ? "bg-felt-raised text-slip" : "text-chalk-dim hover:text-chalk")}>
                  <RewardIcon name={icon} className="size-5" />
                </button>
              ))}
            </div>
            <p className="mt-4 mb-2 font-bold">Unlocks at</p>
            {ruleFor[tier]}
            {clash && <p className="mt-4 rounded-lg bg-felt-raised p-3" role="status">{clash}</p>}
          </section>
        );
      })}
    </div>
  );
}
