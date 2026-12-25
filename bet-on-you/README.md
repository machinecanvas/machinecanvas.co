# Bet On You

A goal app that plays like a betting app. You set a goal, get a daily slip of tasks ("legs"), and collect rewards you chose yourself. The only stake is effort: there's no money in it.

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

## Where things live

- `src/lib/engine.ts`: every rule above, as pure functions, tested in `engine.test.ts`
- `src/lib/store.ts`: Zustand store, saved to local storage
- `src/lib/ai/`: the mock planner, coach lines and reward check
- `src/app/api/plan/route.ts`: goal in, plan out
- `src/components/`: `slip`, `board`, `payouts`, `live`, `setup`, `shell`, and shadcn/ui in `ui`

## Plugging in a real model

Write a `Planner` (see `src/lib/ai/types.ts`) that calls your model and swap it for `mockPlanner` in `src/app/api/plan/route.ts`. The key stays on the server and no screen changes. Validate the model's output against `GoalPlan` before returning it.

## Simulated for now

- **Plans** come from keyword playbooks, not a model.
- **The live coach** is scripted. It reacts to the timer, to you leaving the tab, and to movement or sound if you turn on the camera or mic. Both are read on the device; nothing is recorded or sent.
- **The morning bell** only rings while the app is open in a tab. Reaching a closed app needs a push server.
- **Data** lives in one browser, with no accounts or sync.
