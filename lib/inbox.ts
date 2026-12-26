import "server-only";
import { cookies } from "next/headers";

const cookie = "giftpop-inbox";
const markerCookie = "giftpop-wait";

export async function hashKey(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function inboxKey() {
  const token = (await cookies()).get(cookie)?.value;
  return token ? hashKey(token) : "";
}

export async function rememberInbox(token: string, secure: boolean) {
  const jar = await cookies();
  jar.set(cookie, token, {
    path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 365 * 86400,
  });
}

const markerHash = (token: string) => hashKey(`waiting:${token}`);

// This marker only prevents a guest who opts in later from receiving their own gift.
// It must never grant inbox access, even after that guest starts receiving.
// A retried send passes its request ID, so a marker whose cookie was lost with the first response comes back the same.
export async function queueMarker(seed?: string | null) {
  const jar = await cookies();
  const previous = jar.get(markerCookie)?.value;
  const token = previous || seed || crypto.randomUUID();
  return {
    hash: await markerHash(token),
    remember(secure: boolean) {
      if (!previous) jar.set(markerCookie, token, {
        path: "/", httpOnly: true, sameSite: "lax", secure, maxAge: 365 * 86400,
      });
    },
  };
}

export async function waitingMarker() {
  const token = (await cookies()).get(markerCookie)?.value;
  return token ? markerHash(token) : null;
}
