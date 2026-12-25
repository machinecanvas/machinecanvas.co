import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Server only. Without a key the app still works, on its built-in templates. */
export const hasClaude = () => !!process.env.ANTHROPIC_API_KEY;

/** Claude wouldn't take this one on. Callers should say so, not paper over it with a template. */
export class DeclinedError extends Error {}

let client: Anthropic | null = null;

interface Ask<T extends z.ZodType> {
  system: string;
  input: unknown;
  schema: T;
  effort: "low" | "medium";
  timeoutMs: number;
}

/** One question, one answer in the shape of `schema`. */
export async function askClaude<T extends z.ZodType>({ system, input, schema, effort, timeoutMs }: Ask<T>): Promise<z.infer<T>> {
  client ??= new Anthropic({ maxRetries: 1 });
  const res = await client.beta.messages.parse(
    {
      model: "claude-opus-5-6",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      messages: [{ role: "user", content: JSON.stringify(input) }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
    },
    // Covers the retry too, so nobody is left waiting past the route's limit.
    { signal: AbortSignal.timeout(timeoutMs) },
  );
  if (res.stop_reason === "refusal") throw new DeclinedError("refusal");
  if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new Error(`No usable answer: ${res.stop_reason}`);
  return res.parsed_output;
}
