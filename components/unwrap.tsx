"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Gift, Sparkles } from "lucide-react";
import { pathFor, presentDetails, type Inside, type Parcel } from "@/lib/gift";
import { Flurries, lightMode, Stage } from "./box";
import { chime } from "@/lib/sound";
import { Countdown, useMidnight } from "./countdown";
import { PresentIcon } from "./present";
import { useLanguage } from "./language";
import type { ErrorKey } from "@/lib/i18n";
import { translatedFortune } from "@/lib/fortunes";

function Confetti() {
  return <div className="confetti" aria-hidden>
    {Array.from({ length: 60 }, (_, i) => <i key={i} style={{
      "--x": `${(i * 71) % 116 - 58}vw`, "--y": `${-15 - (i * 17) % 61}vh`,
      "--turn": `${(i * 33) % 360}deg`, "--delay": `${(i * 17) % 320}ms`,
    } as CSSProperties}/>)}
  </div>;
}

export function Unwrap({ gift }: { gift: Parcel }) {
  const { lang, t } = useLanguage();
  const seconds = useMidnight();
  const [opening, setOpening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [inside, setInside] = useState<Inside | null>(null);
  const [error, setError] = useState<ErrorKey | "">("");
  const [celebrate, setCelebrate] = useState(false);
  async function unwrap() {
    if (loading || seconds !== 0) return;
    setLoading(true); setError("");
    try {
      const res = await fetch(`/api/gifts/${gift.id}`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ offset: new Date(2027, 0, 1).getTimezoneOffset() }) });
      if (!res.ok) {
        setError(res.status === 423 ? "locked" : "open");
        return;
      }
      const result: Inside = await res.json();
      chime(1);
      if (!lightMode()) {
        setOpening(true);
        await new Promise(resolve => setTimeout(resolve, 840));
        setCelebrate(true);
        await new Promise(resolve => setTimeout(resolve, 280));
      }
      chime(5);
      setInside(result);
    } catch { setError("unwrap"); }
    finally { setLoading(false); }
  }
  const artwork = inside && presentDetails(inside.present)?.[0];
  const present = inside && artwork && t.present(inside.present);
  return <>
    {celebrate && <Confetti/>}
    {inside && artwork && present ? <article className="reveal">
      <div className="prize"><PresentIcon present={artwork}/></div>
      <span className="kicker">{t.for} {gift.inbox ? gift.to : `@${gift.to}`} · {t.from} {inside.from ? `@${inside.from}` : t.anonymous}</span>
      <h1>{present[0]}</h1><p>{present[1]}</p>
      {inside.note && <blockquote>{inside.note}</blockquote>}
      <section className="fortune"><h3><Sparkles size={19}/> {t.fortune}</h3>{translatedFortune(inside.fortune, lang)}</section>
      <Link className="primary" href={inside.from ? `/?to=${inside.from}${gift.private ? "&private=1" : ""}` : "/"}>{inside.from ? t.sendBack : t.pass} <ArrowRight/></Link>
      {gift.inbox && <Link href="/inbox" prefetch={false} className="text-link">{t.backToInbox} <ArrowRight/></Link>}
      {!inside.from && !gift.inbox && <p className="anonymous">{t.unnamed}</p>}
      {!gift.private && <Link className="text-link" href={pathFor(gift.to)}>{t.seePile(gift.to)}</Link>}
    </article> : <div className="studio wrapped">
      <Flurries/>
      <div className="intro">
        <span className="kicker"><Gift size={18}/>{gift.inbox ? t.anonymousGift : gift.private ? t.privateGift : t.newYearGift}</span>
        <h1>{t.for} <em>{gift.inbox ? gift.to : `@${gift.to}`}</em></h1>
      </div>
      <Stage wrap={gift} opening={opening} onCenter={seconds === 0 ? unwrap : undefined}
        centerLabel={seconds === 0 ? t.open : undefined}/>
      <section className="panel sent">
        <Countdown seconds={seconds}/>
        {seconds === 0 && <button className="primary" onClick={unwrap} disabled={loading}>{loading ? t.unwrapping : t.unwrap}<Gift size={20}/></button>}
        {error && <p role="alert">{t.errors[error]}</p>}
        {seconds !== 0 && <Link className="primary" href="/">{t.make} <ArrowRight/></Link>}
        {gift.inbox && <Link href="/inbox" prefetch={false} className="text-link">{t.backToInbox} <ArrowRight/></Link>}
        {!gift.private && <Link href={pathFor(gift.to)} className="text-link">{t.wholePile} <ArrowRight/></Link>}
      </section>
    </div>}
  </>;
}
