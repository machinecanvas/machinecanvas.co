# Bet On You

A manifesting app that plays like a betting app, where the bet is on you. You say the dream as if it's already true, get a daily slip of tasks ("legs"), and collect rewards you chose yourself. The only stake is effort: there's no money in it.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. "See a demo" on the first screen loads eleven days of sample history.

`npm test`, `npm run lint`, `npm run typecheck` and `npm run build` are the checks.

## Version 1 and the People version

Version 1, for the App Store, is the goal app alone: free, no accounts, nobody else's goals, no pots and no prices. `src/lib/edition.ts` decides. Set `NEXT_PUBLIC_PEOPLE=1` when building to bring the rest back, and `NEXT_PUBLIC_ACCOUNTS=1` as well for the real list instead of samples. Those screens are `page.people.tsx` files, which version 1 doesn't build. Before shipping the People version, put name, email and user ID back in `PrivacyInfo.xcprivacy`, and update the privacy policy and store answers.

The privacy policy and help pages are `src/app/privacy` and `src/app/support`, on the server. They stay off until `COMPANY_DETAILS` and `SUPPORT_EMAIL` are in the `ai-server` environment.

## How the game works

| Thing | Rule |
| --- | --- |
| Day | Lands at the share of legs you set (100%, 80% or 60%) |
| Cash-out | A smaller reward for part of a day. Finishing the day upgrades it if you haven't collected it |
| Week | Seven days from your first bet, not Monday to Sunday. Rest days lower the target |
| Streak | Landed days in a row. Rest and part-landed days hold it, a miss ends it |
| Form | Recency-weighted completion over 21 days, plus a small streak bonus. An unfinished today never lowers it |
| Odds | One price per goal (`src/lib/odds.ts`). Five taps at setup set the opening price, between 25/1 and 3/1. After that it moves with form, and with the share of the whole road's steps really done, which counts most near the end. Nobody becomes the favourite on form alone. It's a game score, not a forecast |

Unticking a leg takes back an uncollected reward. Collected ones are final.

## The person comes first

- **The opening:** the first time the app opens each day, it fills the screen with your own "I am" statement and a line drawn from what you've actually landed (`src/components/you`).
- **The water ritual** (`/ritual`, rules in `src/lib/ritual.ts`): get clear on what you want and why, speak it into the kettle, let it out with the steam, pour it, set it solid in the freezer, then confirm it with the ice cube. The person taps through each stage when it has really happened
- **Daydream** (`/daydream`): a few quiet prompts to picture it as done, with a version for falling asleep that goes dark by itself
- **Drip**: the water, as a character. A drop, a cloud when it rises, ice when it's done. Steps, landed days and the practice earn points (`src/lib/points.ts`), points make levels, and levels win hats
- **Move** (`/move`): one real, physical thing to do towards it, beside what's left of the day's steps. Finishing it adds it to the evidence
- **Evidence** (`/evidence`): a journal of small signs, read back in the evening with the steps landed that day
- **Saying the goal aloud** uses the browser's own speech recognition, which some browsers run online. It's hidden where unsupported.

### Sticking with it

The rules are in `src/lib/check-in.ts` and the screens in `src/components/goal`. None of it uses AI.

- **A small day:** after a missed day, one tap shrinks today's steps to their two-minute starters. It still counts.
- **Weekly check-in:** every seven days, "too much", "about right" or "too easy" changes the minutes from today on, and a step that never got done can be swapped for its starter.
- **Evening nudge:** 7pm on the phone if there's something left, for up to three days since the app was last opened.
- **Notes:** a line or two on any day in the diary. They stay on the phone.
- **Finishing:** "I've reached this goal" stops its steps and keeps it with the wins for good. When a goal's time runs out, the app asks if they made it or want another month. A reached goal stays on the profile until its pot is claimed or gone.

## Where things live

- `src/lib/engine.ts`: every rule above, as pure functions, tested in `engine.test.ts`
- `src/lib/store.ts`: Zustand store, saved to local storage
- `src/lib/ai/`: the Claude planner, the built-in templates and coach lines, and the reward check
- `src/app/api/plan/route.ts`: goal in, plan out
- `src/components/`: `slip`, `board`, `payouts`, `live`, `ritual`, `you`, `setup`, `shell`, and shadcn/ui in `ui`

## iPhone app

`ios/` is an Xcode project made with [Capacitor](https://capacitorjs.com). The screens are bundled inside the app, so it opens offline. Building needs a Mac with Xcode, and Node 24 or newer.

```
npm install
npm run build:app
npm run open:app
```

In Xcode, choose your team under Signing & Capabilities, pick a phone, and press Run. Run `build:app` again after any change to `src`.

- **AI:** set `NEXT_PUBLIC_API_URL` to the server's address when running `build:app`. Without it the app uses the built-in steps and never mentions Claude. The API key belongs on that server, never in the app.
- **Permission:** nothing goes to Claude until the person says yes, and they can change it in Settings.
- **On the phone:** `src/lib/native.ts` covers saving, vibration and notifications. `src/lib/alerts.ts` decides which notifications are waiting: two weeks of mornings, a second ring 20 minutes later, a 7pm nudge, pushes after "I'm putting it off", and the ice.
- **Hesitation:** `src/lib/hesitation.ts` guesses from sound level, distance moved and time whether someone is putting a step off. Sound and location stay in memory. iOS pauses this when the phone is locked, so the waiting notifications take over.
- **Prices:** `src/lib/plus.ts` holds proposed prices and the 14-day trial. The trial counts down, but nothing is on sale or locked until StoreKit is added.
- **Widget:** `ios/App/BetWidget`. `src/lib/widget.ts` works out two weeks of days and the app leaves them in an App Group folder, `group.com.machinecanvas.betonyou`, so the widget changes at midnight by itself. Xcode registers the group when you choose your team for both targets.
- **App ID:** `com.machinecanvas.betonyou`, in `capacitor.config.ts` and the Xcode project. It can't change once the app is uploaded to App Store Connect.
- **Submitting:** `docs/app-store.md` has the listing, the privacy and age answers, and the reviewer's note. The pictures are in `docs/store/`.

### TestFlight

`.github/workflows/bet-on-you-testflight.yml` builds a private test version on GitHub's Mac and sends it to Apple. It never submits to the App Store. In the repository's settings, make an environment called `testflight`, add yourself as a required reviewer, and give it four secrets:

- `APPLE_TEAM_ID`: from Membership details in your Apple Developer account
- `APPLE_KEY_ID`, `APPLE_ISSUER_ID` and `APPLE_API_KEY`: from a team key with Admin access, made in App Store Connect under Users and Access, Integrations. `APPLE_API_KEY` is the whole text of the `.p8` file

Then add the `testflight` label to a pull request, and approve the run when GitHub asks.

## Preview

`npm run build:preview` packs the screens into `preview/`, a few files that run from any folder with no server. It uses the built-in steps instead of Claude, and leaves out what only a phone can do.

## Claude

Plans (`/api/plan`) are written by Claude: one call when someone taps Make my plan, up to 5 per device in 30 days. Everything else, the live coach included, is built in. Put an API key from the [Claude Console](https://platform.claude.com) in `.env.local`, which git ignores, or in your host's environment variables:

```
ANTHROPIC_API_KEY=...
```

- **No key, or Claude can't be reached:** the app uses its built-in templates, and setup says the plan is a general one.
- **Rules don't depend on the model:** `fitPlan` holds every plan to the person's time and days, and the alcohol and gambling warnings are the app's own.
- **Goals that could hurt someone** get a message, not a plan.
- **What's sent**, once the person agrees: the goal, minutes, free days, timescale and answers to the three questions. Never the name, rewards or history. This model needs 30-day data retention.
- **The server:** `BUILD_TARGET=server` builds the server routes and no screens, and answers only the iPhone app. It also holds accounts. It runs on Vercel as `bet-on-you-ai`, where `ANTHROPIC_API_KEY` is set as a sensitive variable for production only. `scripts/deploy-ai.sh` sets it all up and `scripts/check-ai.sh` tests it, both run by the `ai-server` label once the owner approves.
- **Cost:** each plan is billed. The app's origin can be faked, so the guards are a rate limit per address in Vercel's firewall and prepaid credit with auto-reload off.

## Accounts

The server holds accounts and the real People list. Version 1 doesn't use it. A build without `NEXT_PUBLIC_ACCOUNTS=1`, such as the preview, keeps using samples and never asks for a code.

- **Signing up:** first name, email and an over-18 tick, then a 6-number code by email. It works once, for 10 minutes and 5 tries. The server keeps only scrambled codes and sign-in tokens.
- **Your account** is at the top of Settings, with links from the front page, People and Your profile. It's where someone signs up, signs back in, changes their name or email, signs out or deletes everything. A new email only counts once its own code is typed in, and the old address is told.
- **What the server holds:** name, email, and, once someone goes on the list, their goal, their stages, four answers, odds and step count. Diaries, evidence and rewards stay on the phone.
- **The rules** are in `src/lib/server/list.ts`. Once a stage is backed, the goal and stage can't be swapped until it's over, and its date moves only for the one pause. Each stage is a row in `stages` with its own pot. Steps and odds come from the phone, so a person could fake them. That's why neither counts as proof.
- **Checking proof** (`src/lib/server/proof.ts`): only when a stage has money behind it. "I've done it" gives the person a one-time code and asks them to email photos, with the code written on paper in the picture, to `PROOF_TO`. The admin gets the details and a private link with two buttons, yes or not enough proof. A no can carry a note and can still become a yes. A yes is final. The next stage waits for the answer. Photos live only in that inbox, so delete them once a goal is settled and when someone asks. The promised proof locks once someone backs it, and the finish date can't be backdated by more than a time zone's difference.
- **Practice money:** backing on the real list is counted in `practice_pledges`. No payment is taken.
- **Keeping it safe:** rude words, links and phone numbers are refused. People can report and block. Three reports from different people take someone off the list until `hidden_at` is cleared in the database.
- **Database:** Postgres on Neon, set up by `db/schema.sql`.
- **Email:** Resend, from its test address `onboarding@resend.dev` for now. That only reaches the email the Resend account was opened with, so nobody else can sign up yet. Letting others in needs a domain that's been bought and verified in Resend, then `MAIL_FROM` changed in `scripts/deploy-ai.sh`. `machinecanvas.co` wasn't registered to anyone when checked on 30 December 2026.
- **Switching on:** add `DATABASE_URL`, `RESEND_API_KEY`, `REPORTS_TO` and `PROOF_TO` to the `ai-server` environment, run the `ai-server` label, then build with `NEXT_PUBLIC_PEOPLE` and `NEXT_PUBLIC_ACCOUNTS` both set to 1.
- **Testing:** `TEST_DATABASE_URL=postgres://… npm test` runs the server tests against a throwaway database, which is wiped each time. Without it they're skipped.

## Still simulated in the People version

- **People.** Your goal goes on a profile with four answers and a stage: what you'll have done in 60 days. Other people can put £2 to £999,999 behind that stage. Finish it on time and you get all of its pot, up to a week late and you get half, and the rest goes to a good cause. Then you set the next stage, with an empty pot. Each stage has one 14-day pause. Anyone can look without signing up. Backing or placing a goal asks for a first name, an email and an over-18 tick. Until accounts are switched on this is a working mock-up: the people and backers are samples in `src/lib/people.ts`, pledges are saved on the device, and no payment is taken. Going live needs accounts switched on, a charity that has agreed, and a payment company. The plan is Stripe Connect. It holds money for 90 days at most in the UK, and a stage with its pause and a late week comes to 81, which leaves 9 to check proof and pay. Stripe hasn't been asked yet: crowdfunding needs its approval, and its UK fee for paying people out needs confirming.
- **Fees.** Backers are meant to cover the card fee on top of what they give, such as "£10 + 35p fee". It isn't on the pay screen yet, because Apple and a solicitor need to agree it. When it is, it goes in the terms and conditions and on the pay screen, as the full price has to be shown before someone pays.
- **The coach's voice.** Every spoken line is a recording in `public/voice/`, made once with ElevenLabs (voice "Charlie", model `eleven_v4`), so it works offline and costs nothing to play. A line's file is named after its words. Reword or add one and `speak.test.ts` fails until it has a recording. That Charlie is due to be withdrawn on 31 December 2026; the same actor's "Charlie (from ElevenLabs Default Voices)" in the voice library is the nearest match for new lines.
- **The live coach's senses.** It reacts to the timer, to you leaving the tab, and to movement or sound if you turn on the camera or mic. Both are read on the device; nothing is recorded or sent.
- **The morning bell** only rings while the app is open in a tab. Reaching a closed app needs a push server.
- **Goals and history** live on one device and don't sync, even with an account.
