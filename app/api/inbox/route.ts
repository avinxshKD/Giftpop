import { validName } from "@/lib/gift";
import { hashKey, inboxKey, rememberInbox } from "@/lib/inbox";
import { createInbox, hasInbox, setReceiving } from "@/lib/store";
import { rateLimit } from "@/lib/limit";

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      Number(request.headers.get("content-length")) > 1024) return new Response(null, { status: 400 });
  const limited = await rateLimit(request, "INBOX_LIMIT");
  if (limited) return limited;

  const input = await request.json().catch(() => null);
  const key = await inboxKey();
  if (typeof input?.active === "boolean") {
    if (!await setReceiving(key, input.active)) {
      return Response.json({ error: "This inbox is no longer available in this browser." }, { status: 404 });
    }
  } else {
    if (await hasInbox(key)) return Response.json({ error: "You already have an inbox. Refresh to see your gifts." }, { status: 409 });
    const name = typeof input?.name === "string" ? input.name.trim().replace(/^@/, "") : "";
    if (!validName(name.toLowerCase())) {
      return Response.json({ error: "Use 1–30 letters, numbers, underscores, dots or hyphens. Start with a letter, number or underscore." }, { status: 400 });
    }
    const token = crypto.randomUUID();
    await createInbox(await hashKey(token), name);
    await rememberInbox(token, new URL(request.url).protocol === "https:");
  }
  return Response.json({ ok: true });
}
