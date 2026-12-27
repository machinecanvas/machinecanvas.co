import { preflight } from "@/lib/cors";
import { mustBe, whoIs } from "@/lib/server/accounts";
import { answer } from "@/lib/server/answer";
import { block, leaveList, pledge, readList, report, saveGoal } from "@/lib/server/list";

export const OPTIONS = preflight;
export const POST = answer({
  list: async (request) => readList(await whoIs(request)),
  save: async (request, body) => saveGoal(await mustBe(request), body),
  leave: async (request) => leaveList(await mustBe(request)),
  pledge: async (request, body) => pledge(await mustBe(request), body),
  block: async (request, body) => block(await mustBe(request), body),
  report: async (request, body) => report(await mustBe(request), body),
});
