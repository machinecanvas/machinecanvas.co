/**
 * Spots a reward that's the very thing someone is trying to cut down on.
 * It only ever informs. The choice stays theirs.
 */
const GROUPS: [RegExp, string][] = [
  [/\b(weed|joints?|spliffs?|cannabis|marijuana|smok\w*|bong|thc)\b/i, "smoking"],
  [/\b(cig\w*|vap\w*|nicotine|smok\w*|tobacco)\b/i, "nicotine"],
  [/\b(drink|drinks|drinking|booze|alcohol\w*|beers?|wine|pints?|whisk\w*|gin|sober|cocktails?)\b/i, "drinking"],
  [/\b(gam(e|es|ing)|xbox|playstation|fortnite)\b/i, "gaming"],
  [/\b(scroll\w*|tiktok|instagram|social media)\b/i, "scrolling"],
];
const CUTTING = /\b(quit|quitting|stop|stopping|give up|giving up|cut|cutting|less|reduce|sober|without)\b/i;

export function rewardClash(goal: string, reward: string): string | null {
  if (!CUTTING.test(goal)) return null;
  const hit = GROUPS.find(([re]) => re.test(goal) && re.test(reward));
  return hit
    ? `Your goal is about ${hit[1]} and so is this reward. That can work if you're tapering. If you're stopping, another treat may back you better.`
    : null;
}
