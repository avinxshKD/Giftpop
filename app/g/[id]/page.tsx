import { notFound } from "next/navigation";
import { parcel } from "@/lib/store";
import { giftPath } from "@/lib/gift";
import { preview } from "@/lib/metadata";
import { Unwrap } from "@/components/unwrap";
import { locale } from "@/lib/locale";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const gift = await parcel((await params).id);
  if (!gift) notFound();
  if (gift.inbox) return { title: `${(await locale()).t.forYou} · Giftpop`, robots: { index: false, follow: false } };
  return preview(gift.to, giftPath(gift.id));
}

export default async function GiftPage({ params }: Props) {
  const gift = await parcel((await params).id);
  if (!gift) notFound();
  return <Unwrap key={gift.id} gift={gift}/>;
}
