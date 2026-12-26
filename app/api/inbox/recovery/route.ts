import { hashKey, inboxKey, rememberInbox, waitingMarker } from "@/lib/inbox";
import { rateLimit } from "@/lib/limit";
import { makeRecoveryCode, normalizeRecoveryCode } from "@/lib/recovery";
import { hasInbox, restoreInbox, updateRecovery } from "@/lib/store";

const headers = { "Cache-Control": "private, no-store" };
const fail = (status: number) => new Response(null, { status, headers });
const hashCode = (code: string) => hashKey(`giftpop-recovery:${code}`);

export async function POST(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return fail(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      Number(request.headers.get("content-length")) > 1024) return fail(400);
  const limited = await rateLimit(request, "INBOX_LIMIT");
  if (limited) return limited;

  const input = await request.json().catch(() => null);
  const action = input?.action;
  const key = await inboxKey();
  if (action === "restore") {
    if (await hasInbox(key)) return fail(409);
    const code = normalizeRecoveryCode(input.code);
    if (!code) return fail(400);
    const token = crypto.randomUUID();
    if (!await restoreInbox(await hashCode(code), await hashKey(token), await waitingMarker())) return fail(400);
    await rememberInbox(token, new URL(request.url).protocol === "https:");
    return Response.json({ ok: true }, { headers });
  }

  if (action !== "create" && action !== "replace" && action !== "remove") return fail(400);
  if (!key) return fail(404);
  const code = action === "remove" ? null : makeRecoveryCode();
  const hash = code && await hashCode(normalizeRecoveryCode(code)!);
  if (!await updateRecovery(key, hash, action !== "create")) return fail(409);
  return Response.json(code ? { code } : { ok: true }, { headers });
}
