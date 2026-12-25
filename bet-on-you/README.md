# Bet On You

A manifesting app that plays like a betting app, where the bet is on you. You say the dream as if it's already true, get a daily slip of tasks ("legs"), and collect rewards you chose yourself. The only stake is effort: there's no money in it.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. "See a demo" on the first screen loads eleven days of sample history.

`npm test`, `npm run lint`, `npm run typecheck` and `npm run build` are the checks.

## How the game works

| Thing | Rule |
| --- | --- |
| Day | Lands at the share of legs you set (100%, 80% or 60%) |
| Cash-out | A smaller reward for part of a day. Finishing the day upgrades it if you haven't collected it |
| Week | Seven days from your first bet, not Monday to Sunday. Rest days lower the target |
| Streak | Landed days in a row. Rest and part-landed days hold it, a miss ends it |
| Form | Recency-weighted completion over 21 days, plus a small streak bonus. An unfinished today never lowers it |
| Price | Form mapped onto traditional odds. It's a game score, not a forecast |

Unticking a leg takes back an uncollected reward. Collected ones are final.

## The person comes first

- **The opening:** the first time the app opens each day, it fills the screen with your own "I am" statement and a line drawn from what you've actually landed (`src/components/you`).
- **The water ritual** (`/ritual`, rules in `src/lib/ritual.ts`): set an intention in the kettle, let it out with the steam, set it solid in the freezer, then confirm it with the ice cube. The person taps through each stage when it has really happened, and the freezer time is only a guide.
- **Saying the goal aloud** uses the browser's own speech recognition, which some browsers run online. It's hidden where unsupported.

## Where things live

- `src/lib/engine.ts`: every rule above, as pure functions, tested in `engine.test.ts`
- `src/lib/store.ts`: Zustand store, saved to local storage
- `src/lib/ai/`: the Claude planner and coach, the built-in templates, and the reward check
- `src/app/api/plan/route.ts`: goal in, plan out
- `src/app/api/coach/route.ts`: a task in, coach lines out
- `src/components/`: `slip`, `board`, `payouts`, `live`, `ritual`, `you`, `setup`, `shell`, and shadcn/ui in `ui`

## Claude

Plans (`/api/plan`) and live coach lines (`/api/coach`) are written by Claude. Put an API key from the [Claude Console](https://platform.claude.com) in `.env.local`, which git ignores, or in your host's environment variables:

```
ANTHROPIC_API_KEY=...
```

- **No key, or Claude can't be reached:** the app uses its built-in templates and coach lines, and setup says the plan is a general one.
- **Rules don't depend on the model:** `fitPlan` holds every plan to the person's time and days, and the alcohol and gambling warnings are the app's own.
- **Goals that could hurt someone** get a message, not a plan.
- **What's sent:** the goal, minutes and free days for a plan; the "I am" line and the task for the coach. Never the name, rewards or history. This model needs 30-day data retention.
- **Cost:** both routes are open to anyone who can open the site, and each call is billed. Set a monthly spend limit in the Console, and add rate limiting before sharing it widely.

## Still simulated

- **The live coach's senses.** It reacts to the timer, to you leaving the tab, and to movement or sound if you turn on the camera or mic. Both are read on the device; nothing is recorded or sent.
- **The morning bell** only rings while the app is open in a tab. Reaching a closed app needs a push server.
- **Data** lives in one browser, with no accounts or sync.
