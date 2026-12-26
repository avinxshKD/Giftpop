import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Gift } from "lucide-react";
import { giftPath, handle, pathFor, validName } from "@/lib/gift";
import { pile } from "@/lib/store";
import { preview } from "@/lib/metadata";
import { Box } from "@/components/box";
import { Share } from "@/components/share";
import { PileClock } from "@/components/countdown";
import { locale } from "@/lib/locale";

type Props = { params: Promise<{ name: string }>; searchParams: Promise<{ before?: string }> };

async function getName(params: Props["params"]) {
  // The page segment can arrive encoded even when metadata gets the literal @.
  const name = (await params).name.replace(/^%40/, "@");
  if (!name.startsWith("@") || !validName(handle(name))) notFound();
  return handle(name);
}

export async function generateMetadata({ params }: Props) {
  const name = await getName(params);
  return preview(name, pathFor(name), true);
}

export default async function PilePage({ params, searchParams }: Props) {
  const name = await getName(params);
  const before = Number((await searchParams).before);
  const older = Number.isSafeInteger(before) && before > 0;
  const [{ t }, { total, gifts, next }] = await Promise.all([locale(), pile(name, older ? before : Number.MAX_SAFE_INTEGER)]);
  return <section className="pile">
    <h1>{t.pile[0]}<em>@{name}</em>{t.pile[1]}</h1>
    <div className="kicker"><Gift size={18}/>{t.publicCount(total)}</div>
    <PileClock/>
    <div className="grid">
      {gifts.map(({ id, paper, pattern, ribbon, bow }, i) => <Link key={id} href={giftPath(id)} prefetch={false} aria-label={`${t.viewGift} ${i + 1}`}>
        <Box wrap={{ paper, pattern, ribbon, bow }} small/>
      </Link>)}
    </div>
    {total === 0 && <p>{t.emptyPile}</p>}
    {older && <Link className="text-link" href={pathFor(name)}>{t.newest}</Link>}
    {next && <Link className="text-link" href={`${pathFor(name)}?before=${next}`}>{t.older} <ArrowRight/></Link>}
    <div className="pile-actions">
      <Link href={`/?to=${name}`} className="primary">{t.sendTo(name)} <ArrowRight/></Link>
      <Share path={pathFor(name)} text={t.sharePile(name)}/>
    </div>
  </section>;
}
