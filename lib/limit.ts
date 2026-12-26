import "server-only";
import type { RateLimit } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";

declare global {
  interface CloudflareEnv { GIFT_LIMIT: RateLimit; INBOX_LIMIT: RateLimit }
}

// Sending needs no account, so the key is the client IP. Limits stay loose for shared mobile and office IPs.
export async function rateLimit(request: Request, limiter: "GIFT_LIMIT" | "INBOX_LIMIT") {
  const ip = request.headers.get("cf-connecting-ip");
  if (process.env.GIFT_STORAGE !== "d1" || !ip) return null;
  const { success } = await getCloudflareContext().env[limiter].limit({ key: ip });
  return success ? null : Response.json({ error: "Too many requests. Try again in a minute." },
    { status: 429, headers: { "Retry-After": "60" } });
}
