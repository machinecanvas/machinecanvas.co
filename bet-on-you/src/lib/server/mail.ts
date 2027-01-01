/** Sends through Resend. `MAIL_API` only changes in tests. */
export async function sendMail(to: string, subject: string, text: string) {
  const { RESEND_API_KEY: key, MAIL_FROM: from, MAIL_API = "https://api.resend.com/emails" } = process.env;
  if (!key || !from) throw new Error("RESEND_API_KEY and MAIL_FROM aren't set");
  const res = await fetch(MAIL_API, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Mail was refused with ${res.status}`);
}
