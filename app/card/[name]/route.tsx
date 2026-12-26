import { getCloudflareContext } from "@opennextjs/cloudflare";
import { ImageResponse } from "next/og";
import { validName } from "@/lib/gift";
import { languageFor, messages } from "@/lib/i18n";

async function asset(file: string) {
  if (process.env.GIFT_STORAGE === "d1") {
    const response = await getCloudflareContext().env.ASSETS!.fetch(`https://assets.local/${file}`);
    if (!response.ok) throw new Error(`Missing card asset: ${file}`);
    return response.arrayBuffer();
  }
  return Uint8Array.from(process.getBuiltinModule("node:fs").readFileSync(`public/${file}`)).buffer;
}

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!validName(name)) return new Response(null, { status: 404 });
  const url = new URL(req.url);
  const lang = languageFor(url.searchParams.get("lang"));
  const pile = url.searchParams.has("pile");
  const t = messages[lang];
  const headline = pile ? t.cardPile : t.gotGift;
  // Only public artwork belongs here. Neither the gift URL nor cookies affect these pixels.
  const key = new URL(`/card/${name}?lang=${lang}&pile=${Number(pile)}`, url.origin).href;
  const cache = process.env.GIFT_STORAGE === "d1" ? await caches.open("giftpop-cards-v1").catch(() => null) : null;
  const hit = await cache?.match(key).catch(() => undefined);
  if (hit) return hit;

  const [photo, font, italic] = await Promise.all([asset("parcel.jpg"), asset("display.woff"), asset("display-italic.woff")]);
  const picture = `data:image/jpeg;base64,${Buffer.from(photo).toString("base64")}`;
  const image = new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#f6f2ea", color: "#39251e", fontFamily: "EB Garamond" }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 610 }}>
        <div style={{ display: "flex", fontSize: 52, color: "#691e18", letterSpacing: -2 }}>Gift<span style={{ fontStyle: "italic" }}>pop</span></div>
        <div style={{ margin: "22px 0 62px", width: 75, height: 2, background: "#b99b68" }}/>
        <div style={{ fontSize: Math.min(94, Math.floor(530 / ((name.length + 1) * .82))), fontStyle: "italic", color: "#691e18", lineHeight: 1 }}>{`@${name}`}</div>
        <div style={{ fontSize: Math.min(82, 1000 / headline.length), letterSpacing: -2 }}>{headline}</div>
        <div style={{ fontSize: 32, marginTop: 68 }}>{t.cardDate}</div>
      </div>
      <div style={{ width: 566, height: 582, marginTop: 24, backgroundImage: `url(${picture})`, backgroundSize: "cover", borderRadius: 16 }}/>
    </div>,
    { width: 1200, height: 630, fonts: [
      { name: "EB Garamond", data: font, style: "normal" },
      { name: "EB Garamond", data: italic, style: "italic" },
    ],
      headers: { "Cache-Control": "public, max-age=86400" } },
  );
  if (cache) {
    getCloudflareContext().ctx.waitUntil(cache.put(key, image.clone()).catch(() => {
      console.warn("Could not cache preview artwork");
    }));
  }
  return image;
}
