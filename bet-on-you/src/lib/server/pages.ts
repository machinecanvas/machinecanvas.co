import { connection } from "next/server";

/** The two web pages the App Store needs. Who runs the app comes from the server's settings, so it isn't in the public code. */
const clean = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

export async function page(title: string, body: (who: { company: string; email: string }) => string): Promise<Response> {
  // Read when someone asks, not when it was built.
  await connection();
  const company = process.env.COMPANY_DETAILS?.trim();
  const email = process.env.SUPPORT_EMAIL?.trim();
  // Better no page than one that doesn't say who's responsible.
  if (!company || !email) return new Response("This page isn't ready yet.", { status: 503 });
  const mail = `<a href="mailto:${clean(email)}">${clean(email)}</a>`;
  return new Response(
    `<!doctype html><html lang="en-GB"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Bet On You</title>
<style>body{margin:0;background:#e3f3fd;color:#0b2e1c;font:18px/1.55 system-ui,sans-serif}header{background:#067a43;color:#fff;padding:20px;font-weight:800;font-size:22px}main{max-width:42rem;margin:auto;padding:8px 20px 64px}h1{line-height:1.1}h2{margin-top:2em;line-height:1.2}a{color:#067a43}li{margin:.4em 0}</style>
<header>Bet On You</header><main><h1>${title}</h1>${body({ company: clean(company), email: mail })}</main></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'" } },
  );
}
