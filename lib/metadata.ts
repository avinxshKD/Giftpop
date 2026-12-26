import { headers } from "next/headers";
import type { Metadata } from "next";
import { locale } from "./locale";

export async function preview(name: string, path: string, pile = false): Promise<Metadata> {
  const [h, { lang, t }] = await Promise.all([headers(), locale()]);
  const origin = process.env.SITE_URL || `${h.get("x-forwarded-proto") || "https"}://${h.get("host")}`;
  const title = pile ? `${t.pile[0]}@${name}${t.pile[1]} · Giftpop` : `@${name} ${t.gotGift} 🎁`;
  const description = t.preview;
  const card = new URL(`/card/${name}`, origin);
  if (pile) card.searchParams.set("pile", "1");
  if (lang !== "en") card.searchParams.set("lang", lang);
  const image = card.href;
  return {
    title, description, robots: { index: false, follow: false },
    openGraph: { title, description, type: "website", url: new URL(path, origin).href, siteName: "Giftpop",
      images: [{ url: image, width: 1200, height: 630, type: "image/png", alt: title }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}
