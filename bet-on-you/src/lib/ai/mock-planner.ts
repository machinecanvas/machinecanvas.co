import type { Effort } from "../types";
import type { GoalPlan, Planner, PlannedLeg, PlanRequest } from "./types";

type Run = "all" | "odd" | "even";
/** title, share of the time budget, effort, which sessions it runs on, tip, two-minute starter */
type Row = [string, number, Effort, Run, string, string];

interface Playbook {
  category: string;
  statement: string;
  match: RegExp;
  legs: Row[];
  milestones: [string, string, string, string];
  /** Three later stops, before the goal itself. */
  road: [string, string, string];
}

const PLAYBOOKS: Playbook[] = [
  {
    category: "Cutting down",
    statement: "I'm free, and I choose what I want",
    match: /\b(quit|quitting|stop|give up|giving up|cut down|cut out|cutting|less|reduce|sober|clean from)\b/i,
    legs: [
      ["Write down today's trigger time and your plan for it", 0.15, 1, "all", "Same time every day is the usual pattern. Name it before it arrives.", "Write one time of day. That's the leg started."],
      ["Do the swap: a walk, shower or snack when the urge hits", 0.5, 3, "all", "Most urges fade within about 20 minutes. You only have to outlast one.", "Stand up and change rooms."],
      ["Clear one trigger out of reach", 0.2, 2, "odd", "Making it awkward beats willpower.", "Move one thing to a cupboard."],
      ["Text someone how today went", 0.15, 1, "all", "One line is plenty. Being seen helps.", "Open the chat and type 'today was'."],
    ],
    milestones: ["Spot the pattern", "Beat the usual trigger once a day", "Two easier days in a row", "A new normal for evenings"],
    road: ["A whole month mostly free of it", "Handling a hard week without it", "People notice the difference"],
  },
  {
    category: "Business",
    statement: "I run a business that works",
    match: /\b(business|startup|side hustle|side project|freelanc\w*|clients?|customers?|sell|selling|launch|shop|brand|revenue)\b/i,
    legs: [
      ["Contact one potential customer", 0.25, 3, "all", "Ask about their problem, not your product.", "Write the first line of the message."],
      ["Ship one visible improvement", 0.45, 2, "all", "If nobody could notice it, pick something else.", "Open the project and write what 'done' looks like."],
      ["Post or publish one update", 0.2, 2, "odd", "Rough and real beats polished and late.", "Draft one sentence."],
      ["Check the numbers and pick tomorrow's top job", 0.1, 1, "all", "One number, one job.", "Write tomorrow's job on a note."],
    ],
    milestones: ["Talk to five people", "First thing live", "First yes", "Repeat what worked"],
    road: ["Money in from real customers", "Steady sales every month", "It pays for itself and for you"],
  },
  {
    category: "Coding",
    statement: "I'm someone who builds things",
    match: /\b(code|coding|program\w*|developer|javascript|typescript|python|react|software|build an? (app|website|game))\b/i,
    legs: [
      ["Build one small piece of your project", 0.55, 3, "all", "Small enough to finish today.", "Open the editor and write one comment saying what you'll build."],
      ["Work through one lesson or docs page", 0.3, 2, "all", "Type the examples out. No copy and paste.", "Open the page and read the first heading."],
      ["Write three lines on what you learned", 0.15, 1, "all", "If you can explain it, you own it.", "Write one line."],
    ],
    milestones: ["Set up and first piece working", "Something you can click", "Fix the ugliest part", "Show it to someone"],
    road: ["A finished project online", "People using something you made", "A project you're proud to be known for"],
  },
  {
    category: "Running",
    statement: "I'm a runner",
    match: /\b(5k|10k|half marathon|marathon|jog\w*|running|run (a|further|faster|more|every)|start running|couch to)\b/i,
    legs: [
      ["Run or run-walk at chatting pace", 0.65, 3, "odd", "If you can't talk, slow down. Slow is how you get fast.", "Put your shoes on and stand outside."],
      ["Strength for runners: squats, calf raises, plank", 0.45, 2, "even", "Two easy rounds. Stop well before failure.", "Do five squats."],
      ["Stretch calves, hips and hamstrings", 0.2, 1, "all", "Hold each for 30 seconds.", "One calf stretch against the wall."],
      ["Lay out tomorrow's kit", 0.1, 1, "all", "Remove one excuse the night before.", "Put your shoes by the door."],
    ],
    milestones: ["Finish every session, any pace", "Longer runs, same easy effort", "One non-stop stretch", "Test yourself, then rest"],
    road: ["Running three times a week without thinking", "Double the distance you started with", "Race distance in training"],
  },
  {
    category: "Fitness",
    statement: "I'm strong and getting stronger",
    match: /\b(gym|fit|fitter|fitness|weight|muscle|strong|stronger|strength|workout|exercise|\d*kg|\d*lbs|stone|abs|shape|yoga|swim\w*|cycl\w*)\b/i,
    legs: [
      ["Strength session: push, pull, legs", 0.6, 3, "odd", "Leave two reps in the tank on every set.", "Do one set of one exercise."],
      ["Brisk walk or easy cardio", 0.5, 2, "even", "Fast enough to warm up, easy enough to talk.", "Walk to the end of the road and back."],
      ["Plan one solid meal with protein and veg", 0.15, 1, "all", "Add good things before you cut anything.", "Write down what you're eating next."],
      ["Mobility and stretch", 0.2, 1, "all", "Hips and shoulders first.", "Touch your toes, slowly, once."],
    ],
    milestones: ["Turn up for every session", "Add a rep or a minute", "Notice something feel easier", "Set your new baseline"],
    road: ["Training is part of your week", "Lifting or moving noticeably more", "Clothes, stairs and photos all agree"],
  },
  {
    category: "Language",
    statement: "I speak a new language",
    match: /\b(spanish|french|german|italian|japanese|korean|mandarin|chinese|portuguese|arabic|polish|welsh|dutch|language|fluent)\b/i,
    legs: [
      ["Learn and say aloud ten new words", 0.3, 2, "all", "Whole phrases stick better than single words.", "Learn one word."],
      ["Listen to something at your level", 0.35, 2, "all", "Aim to catch the gist, not every word.", "Press play for two minutes."],
      ["Speak or write five sentences", 0.35, 3, "all", "Mistakes count as reps.", "Say one sentence about today."],
    ],
    milestones: ["Introduce yourself", "Order food and ask for things", "Talk about your week", "Hold a five-minute chat"],
    road: ["Everyday chats without a script", "Following films and jokes", "A whole day without English"],
  },
  {
    category: "Study",
    statement: "I know my stuff and I'm ready",
    match: /\b(exam|study\w*|revis\w*|degree|course|university|college|dissertation|gcse|a-levels?|certification|driving test|theory test)\b/i,
    legs: [
      ["One focused study block, phone in another room", 0.55, 3, "all", "Start with the topic you've been dodging.", "Open the book to the right page."],
      ["Test yourself without notes", 0.3, 2, "all", "Recall beats re-reading every time.", "Answer one question."],
      ["List what tripped you up", 0.15, 1, "all", "That list is tomorrow's plan.", "Write one thing."],
    ],
    milestones: ["Map every topic", "First pass of the hard half", "Timed practice", "Full mock"],
    road: ["Every topic covered once", "Past papers at the mark you need", "Calm and quick under exam conditions"],
  },
  {
    category: "Writing",
    statement: "I'm a writer",
    match: /\b(writ\w*|novel|blog|script|screenplay|poem|poetry|journal\w*)\b/i,
    legs: [
      ["Write new words, no editing", 0.65, 3, "all", "Bad pages can be fixed. Blank ones can't.", "Write one bad sentence."],
      ["Read yesterday's page and fix one thing", 0.2, 2, "all", "One thing only, then stop.", "Read the first paragraph."],
      ["Jot where tomorrow starts", 0.15, 1, "all", "Stop mid-scene and leave yourself a run-up.", "Write three words."],
    ],
    milestones: ["Find your daily word count", "Finish the first section", "Push through the messy middle", "Share a page"],
    road: ["A full first draft of the opening", "The whole rough draft", "Edited and read by people you trust"],
  },
  {
    category: "Money",
    statement: "I'm great with money",
    match: /\b(sav(e|ing|ings)|money|debt|budget\w*|deposit|afford|spend\w*|invest\w*|pay off|buy (a|my|our)( \w+)? (house|home|flat))\b/i,
    legs: [
      ["Log everything you spent today", 0.3, 1, "all", "No judgement, just numbers.", "Log one purchase."],
      ["Move a small amount to savings", 0.2, 2, "all", "Any amount lands the leg.", "Open your banking app."],
      ["Cancel, haggle or swap one cost", 0.5, 3, "odd", "Start with subscriptions you forgot.", "Find one subscription."],
    ],
    milestones: ["See where it goes", "Cut one regular cost", "First savings marker", "Set it to automatic"],
    road: ["A proper cushion in the bank", "A quarter of the way there", "Over halfway, and it runs itself"],
  },
  {
    category: "Sleep",
    statement: "I sleep deeply and wake up ready",
    match: /\b(sleep\w*|wake up|waking|early riser|bedtime|insomnia|morning person)\b/i,
    legs: [
      ["Get outside light soon after waking", 0.35, 2, "all", "Even a grey sky counts.", "Open the curtains."],
      ["Screens off before bed", 0.45, 3, "all", "Charge your phone outside the bedroom.", "Put the charger in another room."],
      ["Write down tomorrow's worries, then close the book", 0.2, 1, "all", "Out of your head, onto paper.", "Write one."],
    ],
    milestones: ["Same wake-up time", "Calmer last hour", "Fewer snoozes", "Feels automatic"],
    road: ["A full month of steady nights", "Good sleep even in a busy week", "Waking before the alarm"],
  },
  {
    category: "Music",
    statement: "I'm a musician",
    match: /\b(guitar|piano|drums?|violin|bass|sing\w*|music\w*|dj|songs?|album|ukulele)\b/i,
    legs: [
      ["Slow practice on the hardest eight bars", 0.45, 3, "all", "Half speed, no mistakes.", "Play one bar, slowly."],
      ["Technique: scales or changes to a click", 0.25, 2, "all", "Even beats fast.", "One scale, once."],
      ["Play something you love, start to finish", 0.3, 1, "all", "This is why you're doing it.", "Pick up the instrument."],
    ],
    milestones: ["Pick one piece", "Hands know the shapes", "Up to tempo", "Play it for someone"],
    road: ["Three pieces from memory", "Playing with or for other people", "A full set you love"],
  },
  {
    category: "Home",
    statement: "I live in a home I love",
    match: /\b(tidy|clean|declutter\w*|house|flat|garden\w*|diy|decorat\w*|room|garage|organi[sz]e)\b/i,
    legs: [
      ["Clear one zone completely", 0.6, 2, "all", "A drawer counts. Finish it.", "Pick up five things."],
      ["Reset the kitchen", 0.25, 1, "all", "Tomorrow-you will notice.", "Wash one cup."],
      ["Bag one lot to bin, sell or donate", 0.15, 2, "odd", "Not sure? Box it with today's date.", "Find one item."],
    ],
    milestones: ["Quick wins", "The room you avoid", "Everything has a place", "Keep it ticking over"],
    road: ["Every room sorted once", "A weekly routine that holds", "The big project finished"],
  },
];

const GENERIC: Omit<Playbook, "match"> = {
  category: "Personal goal",
  statement: "I make my dreams happen",
  legs: [
    ["Do one focused block on it, phone away", 0.6, 3, "all", "Decide the first move before you sit down.", "Write the first tiny step."],
    ["Learn one thing that moves it forward", 0.25, 2, "odd", "One article, one video or one question to someone who's done it.", "Search one question."],
    ["Write what moved and what's next", 0.15, 1, "all", "Two lines keeps the thread.", "Write one line."],
  ],
  milestones: ["Get moving", "Find your rhythm", "Tackle the hard part", "Look back and raise the bar"],
  road: ["The basics are second nature", "Halfway, with proof to show for it", "The hardest part is behind you"],
};

/** Session days by days per week, spaced so hard days get room to recover. */
const PATTERNS: Record<number, number[]> = {
  3: [1, 3, 5],
  4: [1, 2, 4, 6],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
  7: [1, 2, 3, 4, 5, 6, 0],
};

export const sessionDays = (daysPerWeek: number) => PATTERNS[daysPerWeek] ?? PATTERNS[5];

export function tidyTitle(goal: string): string {
  const t = goal
    .trim()
    .replace(/\s+/g, " ")
    .replace(/^(i('d| would)? (really )?(want|like|need|have|am going|plan)( to)?|i'm going to|my goal is( to)?|to) /i, "")
    .replace(/[.!]+$/, "");
  const cut = t.length > 60 ? `${t.slice(0, 57).replace(/\s+\S*$/, "")}…` : t;
  return cut.charAt(0).toUpperCase() + cut.slice(1);
}

const CUTTING = PLAYBOOKS[0].match;

/** Warnings that must always show for these goals, whoever wrote the plan. */
export function safetyNote(goal: string): string | null {
  if (!CUTTING.test(goal)) return null;
  if (/\b(gambl\w*|betting|casino|slots|bookies)\b/i.test(goal)) {
    return "Heads up: this app borrows the look of a betting app. If that's likely to pull you back in, a plainer tracker may serve you better, and that's a good call to make.";
  }
  if (/\b(drink\w*|alcohol|booze|sober)\b/i.test(goal)) {
    return "If you drink heavily most days, talk to a doctor before stopping suddenly. Coming off slowly can be much safer.";
  }
  return null;
}

export function buildPlan({ goal, minutesPerDay, daysPerWeek }: Omit<PlanRequest, "months">): GoalPlan {
  const book = PLAYBOOKS.find((p) => p.match.test(goal)) ?? GENERIC;
  const sessions = sessionDays(daysPerWeek);
  // Five minutes is the smallest leg, so a short budget gets fewer legs.
  const room = Math.max(2, Math.floor(minutesPerDay / 5));

  const legs: PlannedLeg[] = book.legs.slice(0, room).map(([title, portion, effort, run, tip, starter]) => ({
    title,
    minutes: Math.max(5, Math.round((portion * minutesPerDay) / 5) * 5),
    effort,
    days: sessions.filter((_, i) => run === "all" || (run === "odd") === (i % 2 === 0)),
    tip,
    starter,
  }));

  return {
    title: tidyTitle(goal),
    statement: book.statement,
    category: book.category,
    legs,
    milestones: [...book.milestones],
    road: [...book.road],
    note: safetyNote(goal),
    source: "template",
  };
}

export const mockPlanner: Planner = { plan: async (req) => buildPlan(req) };
