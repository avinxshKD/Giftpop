import Link from "next/link";
import { ArrowRight, Inbox } from "lucide-react";
import { Box } from "@/components/box";
import { InboxSettings } from "@/components/inbox-settings";
import { giftPath } from "@/lib/gift";
import { inboxKey } from "@/lib/inbox";
import { received } from "@/lib/store";
import { locale } from "@/lib/locale";

export async function generateMetadata() {
  const { t } = await locale();
  return { title: `${t.inbox} · Giftpop`, robots: { index: false, follow: false } };
}

export default async function MyGifts({ searchParams }: { searchParams: Promise<{ before?: string }> }) {
  const [{ t }, key, params] = await Promise.all([locale(), inboxKey(), searchParams]);
  const before = Number(params.before);
  const older = Number.isSafeInteger(before) && before > 0;
  const page = await received(key, older ? before : Number.MAX_SAFE_INTEGER);
  return <section className="pile inbox">
    <span className="kicker"><Inbox size={20}/> {t.inbox}</span>
    <h1>{page ? <>{t.giftsFor} <em>{page.name}</em></> : <>{t.receive[0]}<em>{t.receive[1]}</em></>}</h1>
    {page && <>
      {page.gifts.length ? <div className="grid">
        {page.gifts.map(({ id, paper, pattern, ribbon, bow }, i) =>
          <Link href={giftPath(id)} key={id} prefetch={false} aria-label={`${t.viewAnonymous} ${i + 1}`}>
            <Box wrap={{ paper, pattern, ribbon, bow }} small/>
          </Link>)}
      </div> : <p>{older ? t.noOlder : t.noGifts}</p>}
      {older && <Link href="/inbox" prefetch={false} className="text-link">{t.newest}</Link>}
      {page.next && <Link href={`/inbox?before=${page.next}`} prefetch={false} className="text-link">{t.older} <ArrowRight/></Link>}
    </>}
    <InboxSettings inbox={page?.settings ?? null} older={older}/>
    <Link className="text-link" href="/">{t.make} <ArrowRight/></Link>
  </section>;
}
