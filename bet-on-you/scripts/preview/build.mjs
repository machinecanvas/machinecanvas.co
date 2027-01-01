// Packs the app into a few files that run from any folder, for a private preview link. Run through `npm run build:preview`.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { build } from "vite";

const here = import.meta.dirname;
const app = `${here}/../..`;
const out = `${app}/preview`;

await build({
  configFile: false,
  root: here,
  publicDir: false,
  logLevel: "error",
  define: { "process.env.NODE_ENV": '"production"', "process.env.NEXT_PUBLIC_API_URL": '""', "process.env.NEXT_PUBLIC_ACCOUNTS": '""', "process.env.NEXT_PUBLIC_PEOPLE": JSON.stringify(process.env.NEXT_PUBLIC_PEOPLE ?? ""), "process.env.NEXT_PUBLIC_VOICE_PATH": '"./voice"' },
  resolve: { alias: { "next/link": `${here}/next.tsx`, "next/navigation": `${here}/next.tsx`, "@": `${app}/src` } },
  plugins: [{
    name: "no-ai-server",
    transform(code, id) {
      if (!id.endsWith("/lib/native.ts")) return;
      const now = code.replace("!isApp() || !!API", "false");
      if (now === code) throw new Error("aiAvailable has changed, so the preview would look for a server that isn't there");
      return now;
    },
  }],
  build: { outDir: out, emptyOutDir: true, rollupOptions: { input: `${here}/main.tsx`, output: { entryFileNames: "app.js", codeSplitting: false } } },
});

// The styles come from the Next build that just ran.
const built = `${app}/out/_next/static`;
const css = readdirSync(`${built}/chunks`).filter((f) => f.endsWith(".css")).map((f) => readFileSync(`${built}/chunks/${f}`, "utf8")).join("\n");
writeFileSync(`${out}/app.css`, css.replaceAll("../media/", "./media/"));
mkdirSync(`${out}/media`, { recursive: true });
for (const f of readdirSync(`${built}/media`)) if (css.includes(f)) cpSync(`${built}/media/${f}`, `${out}/media/${f}`);
cpSync(`${app}/public/voice`, `${out}/voice`, { recursive: true });
for (const f of ["index.html", "app.html"]) cpSync(`${here}/${f}`, `${out}/${f}`);
