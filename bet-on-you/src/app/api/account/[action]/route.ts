import { preflight } from "@/lib/cors";
import { checkCode, deleteAccount, moveAccount, renameAccount, sendCode, signOut } from "@/lib/server/accounts";
import { answer } from "@/lib/server/answer";

export const OPTIONS = preflight;
export const POST = answer({
  code: (_, body, ip) => sendCode(body, ip),
  check: (_, body, ip) => checkCode(body, ip),
  rename: (request, body) => renameAccount(request, body),
  move: (request, body, ip) => moveAccount(request, body, ip),
  signout: (request) => signOut(request),
  delete: (request) => deleteAccount(request),
});
