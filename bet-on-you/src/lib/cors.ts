/** The iPhone app runs from its own origin, so the server has to let it in by name. */
const APP_ORIGIN = "capacitor://localhost";

export function corsHeaders(request: Request): Record<string, string> {
  if (request.headers.get("origin") !== APP_ORIGIN) return {};
  return { "Access-Control-Allow-Origin": APP_ORIGIN, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type, Authorization", Vary: "Origin" };
}

export const preflight = (request: Request) => new Response(null, { status: 204, headers: corsHeaders(request) });

/** Wraps a handler so every answer, errors included, can be read by the app. */
export const withCors = (handler: (request: Request) => Promise<Response>) => async (request: Request) => {
  // The server only serves the app. A script can fake this, so the firewall's rate limit and the prepaid credit are the real guards.
  if (process.env.BUILD_TARGET === "server" && request.headers.get("origin") !== APP_ORIGIN) return new Response(null, { status: 403 });
  const res = await handler(request);
  for (const [k, v] of Object.entries(corsHeaders(request))) res.headers.set(k, v);
  return res;
};
