import { createGift, sendRandom } from "@/lib/store";
import { requestId, validate, validateGift } from "@/lib/rules";
import { rateLimit } from "@/lib/limit";

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 4096) {
    return Response.json({ error: "Expected a small JSON gift." }, { status: 400 });
  }
  const limited = await rateLimit(request, "GIFT_LIMIT");
  if (limited) return limited;
  const input = await request.json().catch(() => null);
  const submission = requestId(input?.requestId);
  if (input?.random === true) {
    const gift = validateGift(input);
    if (!gift) return Response.json({ error: "Check the gift, wrap and note." }, { status: 400 });
    const recipient = await sendRandom(gift, submission, new URL(request.url).protocol === "https:");
    if (!recipient) return Response.json({ queued: true }, { status: 202 });
    return Response.json({ recipient }, { status: 201 });
  }
  const draft = validate(input);
  if (!draft) return Response.json({ error: "Check the gift, name and note." }, { status: 400 });
  const id = await createGift(draft, submission);
  return Response.json({ id }, { status: 201 });
}
