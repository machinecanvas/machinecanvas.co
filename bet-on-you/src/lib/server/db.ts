import { createHash } from "node:crypto";
import postgres from "postgres";

let client: postgres.Sql | undefined;

/** One small pool, opened on first use. `prepare` is off because Neon's pooler hands out a different connection each time. */
export function db(): postgres.Sql {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Refusal("Accounts aren't switched on yet.", 503);
  return (client ??= postgres(url, { max: 5, idle_timeout: 20, connect_timeout: 10, prepare: false, onnotice: () => {}, types: { date: { to: 1082, from: [1082], serialize: (x: string) => x, parse: (x: string) => x } } }));
}

/** An answer meant for the person using the app. Any other error stays in the server's log. */
export class Refusal extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

export const scramble = (...parts: string[]) => createHash("sha256").update(parts.join("\n")).digest("hex");

/** Counts one try. False once there have been more than `most` in the window. */
export async function within(kind: string, who: string, most: number, minutes: number): Promise<boolean> {
  const [row] = await db()<{ count: number }[]>`
    insert into limits (key, count, resets_at) values (${scramble(kind, who)}, 1, now() + ${minutes} * interval '1 minute')
    on conflict (key) do update set
      count = case when limits.resets_at < now() then 1 else limits.count + 1 end,
      resets_at = case when limits.resets_at < now() then excluded.resets_at else limits.resets_at end
    returning count`;
  return row.count <= most;
}
