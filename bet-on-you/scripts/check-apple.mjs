// Asks Apple whether the App Store Connect key works, and says what to fix if it doesn't.
// Given a path, it also writes the key there in the exact layout Xcode expects.
// Needs APPLE_TEAM_ID, APPLE_KEY_ID, APPLE_ISSUER_ID and APPLE_API_KEY. It only reads, and the log is public, so it never prints a value or a reply.
import { createPrivateKey, sign } from "node:crypto";
import { writeFileSync } from "node:fs";

const API = process.env.APPLE_API ?? "https://api.appstoreconnect.apple.com";
const BUNDLE = "com.machinecanvas.betonyou";
const stop = (message) => {
  console.log(`::error::${message}`);
  process.exit(1);
};
const clean = (name) => (process.env[name] ?? "").replace(/\s/g, "") || stop(`${name} is missing from the testflight environment`);
const [team, kid, iss] = ["APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_ISSUER_ID"].map(clean);

let key;
try {
  key = createPrivateKey((process.env.APPLE_API_KEY ?? "").trim() + "\n");
} catch {
  stop("APPLE_API_KEY can't be read. Paste the whole .p8 file again, including its BEGIN and END lines");
}
if (key.asymmetricKeyDetails?.namedCurve !== "prime256v1") stop("APPLE_API_KEY isn't an App Store Connect key");

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
function token(who) {
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: "ES256", kid, typ: "JWT" })}.${b64({ ...who, iat: now, exp: now + 300, aud: "appstoreconnect-v1" })}`;
  return `${body}.${sign("sha256", Buffer.from(body), { key, dsaEncoding: "ieee-p1363" }).toString("base64url")}`;
}
async function ask(path, who = { iss }) {
  const res = await fetch(API + path, { headers: { Authorization: `Bearer ${token(who)}` } });
  const body = await res.json().catch(() => ({}));
  console.log(`${path.split("?")[0]}: ${res.status} ${body.errors?.[0]?.code ?? ""}`);
  return { status: res.status, body };
}

const apps = await ask(`/v1/apps?filter[bundleId]=${BUNDLE}&limit=1`);
if (apps.status === 401) {
  if ((await ask("/v1/apps?limit=1", { sub: "user" })).status !== 401) stop("This is an Individual key. Make a Team key instead, under Users and Access, Integrations, App Store Connect API");
  stop("Apple doesn't recognise the key. APPLE_KEY_ID, APPLE_ISSUER_ID and APPLE_API_KEY don't belong together, or the key was revoked");
}
if (apps.status === 403) stop("Apple knows the key but won't let it in. Either there's an agreement to accept in App Store Connect, or the key needs the Admin role");
if (apps.status !== 200) stop(`Apple answered ${apps.status}. Try again later`);
if (!apps.body.data?.length) stop(`The key works, but this account has no app called ${BUNDLE}`);

const ids = await ask(`/v1/bundleIds?filter[identifier]=${BUNDLE}&limit=200`);
const seed = ids.body.data?.find((d) => d.attributes?.identifier === BUNDLE)?.attributes?.seedId;
console.log(seed ? "The app's team was found" : "The app's team couldn't be confirmed");
if (seed && seed !== team) stop("APPLE_TEAM_ID is a different team from the one that owns the app");
if ((await ask("/v1/users?limit=1")).status === 403) stop("The key works but isn't an Admin key. Apple only signs apps this way for a Team key with the Admin role");
// A key pasted from Windows carries different line endings, which Node forgives and Xcode may not.
const tidy = key.export({ type: "pkcs8", format: "pem" });
console.log(tidy.trim() === process.env.APPLE_API_KEY.trim() ? "The key's layout is standard" : "The key's layout is unusual, so a tidy copy is needed");
if (process.argv[2]) writeFileSync(process.argv[2], tidy, { mode: 0o600 });
console.log("Apple accepts the key, it can see the app, and it has the Admin role.");
