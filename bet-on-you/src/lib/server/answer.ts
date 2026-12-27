import { withCors } from "../cors";
import { Refusal } from "./db";

type Action = (request: Request, body: unknown, ip: string) => Promise<object>;

/** Turns a set of named actions into one route: /api/account/code runs `code`. */
export const answer = (actions: Record<string, Action>) =>
  withCors(async (request) => {
    const run = new Map(Object.entries(actions)).get(new URL(request.url).pathname.split("/").at(-1)!);
    const headers = { "Cache-Control": "no-store" };
    if (!run) return Response.json({ error: "Not found" }, { status: 404, headers });
    try {
      // Vercel sets this header itself, so it can't be faked there.
      const ip = request.headers.get("x-real-ip") ?? "unknown";
      return Response.json(await run(request, await request.json().catch(() => null), ip), { headers });
    } catch (e) {
      if (e instanceof Refusal) return Response.json({ error: e.message }, { status: e.status, headers });
      console.error("Request failed:", e instanceof Error ? e.message : e);
      return Response.json({ error: "Something went wrong at our end. Try again in a minute." }, { status: 500, headers });
    }
  });
