import { contents } from "@/lib/store";
import { unlockAt, validId } from "@/lib/rules";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { offset } = await request.json().catch(() => null) ?? {};
  const midnight = unlockAt(offset);
  if (!validId(id) || midnight === null) return new Response(null, { status: 400 });
  if (Date.now() < midnight) return Response.json({ error: "Locked until local midnight." }, { status: 423 });
  const gift = await contents(id);
  if (!gift) return new Response(null, { status: 404 });
  return Response.json(gift, { headers: { "Cache-Control": "private, no-store" } });
}
