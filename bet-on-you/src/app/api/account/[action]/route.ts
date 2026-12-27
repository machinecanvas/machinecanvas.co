import { preflight } from "@/lib/cors";
import { checkCode, deleteAccount, sendCode, signOut } from "@/lib/server/accounts";
import { answer } from "@/lib/server/answer";

export const OPTIONS = preflight;
export const POST = answer({
  code: (_, body, ip) => sendCode(body, ip),
  check: (_, body, ip) => checkCode(body, ip),
  signout: (request) => signOut(request),
  delete: (request) => deleteAccount(request),
});
