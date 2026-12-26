"use client";

import Link from "next/link";
import { ChevronDown, Heart, Inbox, X, LockKeyhole, Volume2, VolumeX } from "lucide-react";
import { languageFor, languages } from "@/lib/i18n";
import { chime, sound } from "@/lib/sound";
import { useRef, useState } from "react";
import { useLanguage } from "./language";

function Brand() {
  const { t } = useLanguage();
  const [pop, setPop] = useState(0);
  return <Link className="brand" href="/" aria-label={t.home} onClick={() => {
    setPop(n => n + 1);
    chime(5);
  }}>
    <svg viewBox="98 115 1058 1058" aria-hidden>
      <use href="/icon.svg#box-base"/>
      <g key={pop} className={pop ? "popped" : undefined}>
        <g className="brand-spark" fill="#bd9454">
          <path d="M630 358Q648 492 770 510Q648 528 630 662Q612 528 490 510Q612 492 630 358Z"/>
          <path d="M1015 160Q1025 245 1106 252Q1025 264 1015 345Q1005 264 924 252Q1005 245 1015 160Z"/>
          <circle cx="280" cy="512" r="38"/>
        </g>
        <use className="brand-lid" href="/icon.svg#lid-bow"/>
      </g>
    </svg>
    <span>Gift<em>pop</em></span>
  </Link>;
}

function GuideTag() {
  return <svg className="guide-tag" viewBox="0 0 26 26" fill="none" aria-hidden>
    <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="m5 12 6.5-6.5 7.3.3 2.5 2.5.2 7.2-8.2 8.2a2 2 0 0 1-2.8 0l-7.2-7.2a2 2 0 0 1 0-2.8Z"/>
      <circle cx="16.9" cy="10.1" r="1.55"/>
      <path d="M17.3 9.7c1.9-7.1 6-9.4 6.5-6.7.4 2.2-1.5 4.3-3 5.1"/>
    </g>
    <path fill="#a2793f" d="M11.4 10.1c.8 3.7 1.1 4 4.8 4.9-3.7.8-4 1.2-4.8 4.9-.9-3.7-1.2-4.1-4.9-4.9 3.7-.9 4-1.2 4.9-4.9Z"/>
  </svg>;
}

function LanguagePicker() {
  const { lang, choose, t } = useLanguage();
  return <label className="language">
    <b aria-hidden>{lang.toUpperCase()}<ChevronDown size={13}/></b>
    <select aria-label={t.language} title={t.language} value={lang} onChange={e => choose(languageFor(e.target.value))}>
      {Object.entries(languages).map(([code, name]) => <option key={code} value={code} lang={code}>{name}</option>)}
    </select>
  </label>;
}

export function Nav() {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [audible, setAudible] = useState(false);
  return <header>
    <Brand/>
    <nav>
      <Link href="/inbox" prefetch={false} aria-label={t.inbox} title={t.inbox}><Inbox/><span>{t.inbox}</span></Link>
      <button className="guide" onClick={() => dialog.current?.showModal()} aria-label={t.help} title={t.help}
        aria-haspopup="dialog"><GuideTag/><span>{t.help}</span></button>
      <LanguagePicker/>
      <button type="button" aria-label={t.sound} aria-pressed={audible} title={audible ? t.mute : t.unmute}
        onClick={() => setAudible(sound(!audible))}>{audible ? <Volume2/> : <VolumeX/>}</button>
    </nav>
    <dialog ref={dialog} aria-labelledby="popup-title" onClick={(e) => { if (e.currentTarget === e.target) dialog.current?.close(); }}>
      <section>
        <button className="close icon" onClick={() => dialog.current?.close()} aria-label={t.close}><X/></button>
        <h2 id="popup-title"><GuideTag/>{t.help}</h2>
        {t.guide.map((line, i) => <p key={i}>{line}</p>)}
        <div className="hint"><LockKeyhole size={17}/> {t.midnight}</div>
      </section>
    </dialog>
  </header>;
}

export function Support() {
  const { t } = useLanguage();
  return <footer>
    <Heart size={15} fill="currentColor" aria-hidden/>
    <span>{t.enjoying} <a href="https://buymeacoffee.com/avinash865s" target="_blank" rel="noopener noreferrer">{t.support}</a></span>
  </footer>;
}
