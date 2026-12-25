import type { HatId } from "@/lib/points";
import { cn } from "@/lib/utils";

export type Form = "drop" | "cloud" | "ice";
export type Mood = "happy" | "cheer" | "sleep" | "wow";

const INK = "var(--chalk)";

/**
 * Drip, the water you spoke to. A drop to start with, a cloud when it rises, and
 * an ice cube when it's done.
 */
export function Drip({ form = "drop", mood = "happy", hat, still, className }: { form?: Form; mood?: Mood; hat?: HatId | null; still?: boolean; className?: string }) {
  const up = mood === "cheer";
  return (
    <svg viewBox="-4 -14 128 164" className={cn("overflow-visible", className)} aria-hidden>
      <g className={still ? undefined : up ? "drip-jump" : "drip-bob"}>
        {form !== "cloud" && (
          <g fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round">
            <path d="M46 118V142H38M74 118V142H82" strokeLinejoin="round" />
            <path d={up ? "M20 84 2 60" : "M20 88 4 102"} />
            <path d={up ? "M100 84 118 60" : "M100 88 116 102"} />
          </g>
        )}
        <Body form={form} />
        <Face mood={mood} />
        {hat && <Hat id={hat} />}
      </g>
    </svg>
  );
}

function Body({ form }: { form: Form }) {
  if (form === "cloud") {
    const puffs = <><circle cx="32" cy="82" r="24" /><circle cx="60" cy="62" r="32" /><circle cx="90" cy="80" r="26" /><rect x="22" y="78" width="78" height="30" rx="15" /></>;
    return <><g fill={INK} stroke={INK} strokeWidth="10">{puffs}</g><g fill="var(--felt)">{puffs}</g></>;
  }
  if (form === "ice") {
    return (
      <>
        <rect x="14" y="30" width="92" height="92" rx="20" fill="var(--ice)" stroke={INK} strokeWidth="5" />
        <path d="M26 60V52Q26 42 36 42H42" fill="none" stroke="var(--felt)" strokeWidth="7" strokeLinecap="round" />
      </>
    );
  }
  return (
    <>
      <path d="M60 6C72 32 106 52 106 82A46 42 0 0 1 14 82C14 52 48 32 60 6Z" fill="var(--water)" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <path d="M28 72Q32 58 42 50" fill="none" stroke="var(--felt)" strokeWidth="7" strokeLinecap="round" />
    </>
  );
}

/** Centred on 60, 84, so it also fits the kettle and the ice tray. */
export function Face({ mood = "happy" }: { mood?: Mood }) {
  return (
    <g>
      <ellipse cx="33" cy="92" rx="7" ry="5" fill="var(--pop)" />
      <ellipse cx="87" cy="92" rx="7" ry="5" fill="var(--pop)" />
      {mood === "happy" || mood === "wow" ? (
        <g className="drip-blink">
          {[44, 76].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="80" rx={mood === "wow" ? 8 : 6.5} ry={mood === "wow" ? 10 : 8.500} fill={INK} />
              <circle cx={x + 2} cy="76.500" r="2.500" fill="var(--felt)" />
            </g>
          ))}
        </g>
      ) : (
        <path d={mood === "cheer" ? "M36 83Q44 71 52 83M68 83Q76 71 84 83" : "M36 80Q44 88 52 80M68 80Q76 88 84 80"} fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      )}
      {mood === "happy" && <path d="M50 93Q60 103 70 93" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />}
      {mood === "cheer" && <><path d="M46 91H74Q72 110 60 110T46 91Z" fill={INK} /><path d="M52 104Q60 97 68 104Q65 110 60 110T52 104Z" fill="var(--pop)" /></>}
      {mood === "sleep" && <ellipse cx="60" cy="96" rx="4" ry="5" fill={INK} />}
      {mood === "wow" && <ellipse cx="60" cy="99" rx="6" ry="7" fill={INK} />}
    </g>
  );
}

export function Hat({ id }: { id: HatId }) {
  const line = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" } as const;
  switch (id) {
    case "party":
      return <g {...line}><path d="M60-10 36 38Q60 46 84 38Z" fill="var(--pop)" /><g stroke="none" fill="var(--felt)"><circle cx="58" cy="14" r="4" /><circle cx="50" cy="31" r="4" /><circle cx="68" cy="29" r="4" /></g><circle cx="60" cy="-8" r="7" fill="var(--steel)" /></g>;
    case "cap":
      return <g {...line}><path d="M30 40Q30 0 60 0T90 40Z" fill="var(--flame)" /><path d="M78 30H108Q116 30 114 40H78Z" fill="var(--slip)" /><circle cx="60" cy="0" r="4" fill="var(--slip)" /></g>;
    case "shades":
      return <g {...line}><path d="M52 76H68" fill="none" /><rect x="28" y="69" width="27" height="19" rx="7" fill={INK} /><rect x="65" y="69" width="27" height="19" rx="7" fill={INK} /><path d="M35 81 42 74M72 81 79 74" stroke="var(--felt)" strokeLinecap="round" /></g>;
    case "phones":
      return <g {...line}><path d="M12 76C8 6 112 6 108 76" fill="none" strokeWidth="12" /><path d="M12 76C8 6 112 6 108 76" fill="none" stroke="var(--steel)" strokeWidth="5" /><rect x="2" y="66" width="18" height="32" rx="9" fill="var(--pop)" /><rect x="100" y="66" width="18" height="32" rx="9" fill="var(--pop)" /></g>;
    case "bobble":
      return <g {...line}><path d="M30 38Q30 2 60 2T90 38Z" fill="var(--pop)" /><rect x="25" y="30" width="70" height="14" rx="7" fill="var(--felt)" /><circle cx="60" cy="-1" r="10" fill="var(--felt)" /></g>;
    case "top":
      return <g {...line}><path d="M38-8H82L78 34H42Z" fill="var(--slip)" /><path d="M41 20H79L78 34H42Z" fill="var(--steel)" /><rect x="24" y="32" width="72" height="10" rx="5" fill="var(--slip)" /></g>;
    case "crown":
      return <g {...line}><path d="M32 40 26 4 45 18 60-10 75 18 94 4 88 40Z" fill="var(--steel)" /><g stroke="none" fill="var(--pop)"><circle cx="60" cy="24" r="5" /><circle cx="43" cy="29" r="3.500" /><circle cx="77" cy="29" r="3.500" /></g></g>;
  }
}
