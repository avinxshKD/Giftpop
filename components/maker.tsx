"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, Shuffle, Earth, Heart, Hourglass, LockKeyhole, Sparkles, WandSparkles } from "lucide-react";
import { bows, collection, giftPath, handle, initialWrap, papers, pathFor, patterns, pick, presents, ribbons, validName, type Draft, type Wrap } from "@/lib/gift";
import { Flurries, Stage } from "./box";
import { chime } from "@/lib/sound";
import { Share } from "./share";
import { PresentIcon } from "./present";
import { ReceiveGift } from "./receive-gift";
import { useLanguage } from "./language";
import type { ErrorKey } from "@/lib/i18n";

function Swatches<K extends Wrap["paper"] | Wrap["ribbon"]>({ label, colors, value, change }: {
  label: string; colors: Record<K, string>; value: K; change: (key: K) => void;
}) {
  const { t } = useLanguage();
  return <fieldset><legend>{label}<span>{t.option(value)}</span></legend>
    <div className="swatches">{(Object.keys(colors) as K[]).map(name =>
      <button type="button" key={name} aria-label={`${label}: ${t.option(name)}`} title={t.option(name)}
        aria-pressed={name === value} style={{ background: colors[name] }} onClick={() => change(name)}>
        {name === value && <Check color={["Champagne", "Ivory", "Rose", "Blush", "Parchment"].includes(name) ? "var(--ink)" : "white"} strokeWidth={1.6}/>}
      </button>)}</div>
  </fieldset>;
}

function Bow({ style, color }: { style: Wrap["bow"]; color: string }) {
  return <svg aria-hidden viewBox="0 0 64 40" className="bow" fill={color}>
    <g stroke="#250d3126" strokeLinejoin="round" strokeWidth="1.5">
      <path d="M32 14Q26 22 8 30L17 31L16 38Q31 28 32 19Q33 28 48 38L47 31L56 30Q38 22 32 14"/>
      {style === "Rosette" && <path d="M32 18Q8 -5 25 2L32 16Q39 -5 46 3Q49 9 32 21"/>}
      {style !== "Knot" && <>
        <path d="M32 17C17 -1 6 0 5 12S15 26 32 19C49 26 60 24 59 12S47 -1 32 17"/>
        <path fill="#60042650" d="M29 18C6 4 6 18 13 19Q19 21 29 18M35 18C58 4 58 18 51 19Q45 21 35 18"/>
      </>}
      {style === "Rosette" && <path d="M32 18Q5 14 12 25Q20 33 32 19Q44 33 52 25Q59 14 32 18"/>}
      {style === "Knot" && <path d="M29 17L13 10L16 4L31 15L48 4L51 11L34 19Z"/>}
      <rect x="26" y="12" width="12" height="12" rx="5"/>
    </g>
  </svg>;
}

function Decorate({ draft, change }: { draft: Draft; change: (patch: Partial<Draft>) => void }) {
  const { t } = useLanguage();
  const [category, setCategory] = useState(0);
  return <div className="wrapping" data-category={category}>
    <div className="categories">{t.tabs.map((tab, index) =>
      <button type="button" key={index} aria-pressed={index === category} onClick={() => setCategory(index)}>{tab}</button>)}</div>
    <Swatches label={t.paper} colors={papers} value={draft.paper} change={paper => change({ paper })}/>
    <fieldset><legend>{t.tabs[1]}<span>{t.option(draft.pattern)}</span></legend><div className="patterns">
      {patterns.map(pattern => <button key={pattern} type="button" title={t.option(pattern)} aria-label={t.option(pattern)}
        aria-pressed={draft.pattern === pattern} onClick={() => change({ pattern })}>
        {pattern === "Plain" ? <span className="none">{t.option(pattern)}</span> : <div className={`print ${pattern}`}>
          {(pattern === "Stars" || pattern === "Hearts") && Array.from({ length: 6 }, (_, i) =>
            pattern === "Stars" ? <svg key={i} width="14" height="14" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 0L11 8L16 4L12 9L20 10L12 11L16 16L11 12L10 20L9 12L4 16L8 11L0 10L8 9L4 4L9 8Z"/>
            </svg> : <Heart key={i} size={10} fill="currentColor" strokeWidth={1}/>)}
        </div>}
      </button>)}
    </div></fieldset>
    <Swatches label={t.ribbon} colors={ribbons} value={draft.ribbon} change={ribbon => change({ ribbon })}/>
    <fieldset><legend>{t.bow}<span>{t.option(draft.bow)}</span></legend><div className="bows">
      {bows.map(bow => <button key={bow} type="button" title={t.option(bow)} aria-label={t.option(bow)}
        aria-pressed={draft.bow === bow} onClick={() => change({ bow })}>
        {bow === "No bow" ? <span className="none">{t.option(bow)}</span> : <Bow style={bow} color={ribbons[draft.ribbon]}/>}
      </button>)}
    </div></fieldset>
  </div>;
}

type Receipt = { recipient: string } | { queued: true } | { id: string };

export function Maker({ recipient, privately, hasInbox }: { recipient: string; privately: boolean; hasInbox: boolean }) {
  const { t } = useLanguage();
  const [step, setStep] = useState(recipient ? 0 : -1);
  const [draft, setDraft] = useState<Draft>({ ...initialWrap, to: recipient, from: "", note: "", private: privately, present: "lambo" });
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ErrorKey | "">("");
  // Kept across retries of the same gift so a lost response can't deliver it twice. Any edit makes a new gift.
  const submission = useRef<string | null>(null);
  const random = !recipient && !draft.private;
  const change = (patch: Partial<Draft>) => {
    if (step === 0 || patch.present || patch.private !== undefined) chime(step + 1);
    submission.current = null;
    setDraft(old => ({ ...old, ...patch })); setError("");
  };
  const go = (next: number) => {
    setStep(next); setError("");
    chime(next + 2);
    window.scrollTo(0, 0);
  };
  function randomize() {
    if (step === -1) chime(4);
    change({ bow: pick(bows), pattern: pick(patterns),
      paper: pick(Object.keys(papers) as Wrap["paper"][]), ribbon: pick(Object.keys(ribbons) as Wrap["ribbon"][]) });
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (step < 2) return go(step + 1);
    if (!random && (!validName(handle(draft.to)) || (draft.from.trim() && !validName(handle(draft.from))))) {
      return setError("invalidName");
    }
    setBusy(true);
    submission.current ??= crypto.randomUUID();
    try {
      const { paper, pattern, ribbon, bow, note, present } = draft;
      const requestId = submission.current;
      const body = random ? { random: true, paper, pattern, ribbon, bow, note, present, requestId } : { ...draft, requestId };
      const response = await fetch("/api/gifts", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
      });
      if (!response.ok) {
        setError(response.status === 400 ? (random ? "invalidGift" : "invalidAddress") : response.status === 429 ? "busy" : "send");
      } else {
        setReceipt(await response.json());
        submission.current = null;
        window.scrollTo(0, 0);
      }
    } catch { setError("offline"); }
    finally { setBusy(false); }
  }
  if (receipt) return <div className="studio receipt">
    <Flurries/>
    <Stage wrap={draft}/>
    <section className="panel sent" aria-live="polite">
      {"queued" in receipt ? <>
        <span className="kicker"><Hourglass size={17}/> {t.queued}</span>
        <h1>{t.waiting[0]}<em>{t.waiting[1]}</em></h1>
        <p>{t.waitingInfo}</p>
        <Link href="/inbox" prefetch={false} className="primary">{t.inbox} <ArrowRight/></Link>
      </> : "recipient" in receipt ? <>
        <span className="kicker"><Check size={19}/> {t.sent}</span>
        <h1>{t.sentTo} <em>{receipt.recipient}</em>!</h1>
        <p>{t.delivered}</p>
        <Link href="/inbox" prefetch={false} className="primary">{t.inbox} <ArrowRight/></Link>
      </> : <>
        <span className="kicker"><Check size={19}/> {draft.private ? t.ready : t.added}</span>
        <h1>{t.giftFor} <em>@{handle(draft.to)}</em>!</h1>
        <p>{draft.private ? t.sendLink : t.tellThem}</p>
        <Share path={giftPath(receipt.id)} text={t.shareGift(handle(draft.to))}/>
        <Link href={giftPath(receipt.id)} className="text-link">{t.view} <ArrowRight/></Link>
        {!draft.private && <Link className="text-link" href={pathFor(draft.to)}>{t.seePile(handle(draft.to))} <ArrowRight/></Link>}
      </>}
      <button className="text-link" onClick={() => { setReceipt(null); setDraft({ ...initialWrap, from: draft.from, to: recipient, note: "", private: privately, present: "lambo" }); go(0); }}>{t.another} <WandSparkles/></button>
    </section>
  </div>;
  const home = step === -1;
  return <div className={`studio ${home ? "welcome" : step === 0 ? "decorating" : "later"}`}>
    <Flurries/>
    <div className="intro" key={step}>
      {home ? <>
        <h1>{t.hero[0]}<em>{t.hero[1]}</em>{t.hero[2]}</h1>
        <p>{t.intro}</p>
      </> : <>
        <div className="steps" aria-label={t.step(step + 1)}>
          {t.steps.map((name, index) => <button type="button" key={index} disabled={busy || index >= step}
            aria-current={step === index ? "step" : undefined} className={index <= step ? "current" : ""} onClick={() => go(index)}>
            <b>{step > index ? <Check size={13}/> : `0${index + 1}`}</b>{name}
          </button>)}
        </div>
        <h1>{t.headings[step][0]}<em>{t.headings[step][1]}</em></h1>
      </>}
    </div>
    <Stage wrap={draft} extras={home ? collection : undefined} onCenter={home ? () => go(0) : undefined}
      centerLabel={home ? t.edit : undefined}/>
    {home ? <div className="start-actions">
      <div className="start-options">
        <button className="primary" onClick={() => go(0)}>{t.customize} <ArrowRight/></button>
        <ReceiveGift hasInbox={hasInbox}/>
      </div>
      <button className="shuffle" onClick={randomize}><Shuffle size={15}/>{t.shuffleWrapping}</button>
    </div> : <form className="panel maker" onSubmit={submit}>
      {step === 0 && <div className="tools">
        <Decorate draft={draft} change={change}/>
        <button type="button" className="shuffle" onClick={randomize} aria-label={t.shuffle} title={t.shuffle}><Shuffle size={18}/></button>
      </div>}
      {step === 1 && <div className="contents">
        <p>{t.pick}</p>
        <div className="presents">{presents.map(([present]) =>
          <button key={present} type="button" aria-pressed={present === draft.present} onClick={() => change({ present })}>
            <PresentIcon present={present}/>{t.present(present)[0]}
          </button>)}</div>
        <label>{t.note} <small>{draft.note.length}/240</small>
          <textarea value={draft.note} maxLength={240} placeholder={t.placeholder} onChange={e => change({ note: e.target.value })}/>
        </label>
        <div className="hint"><Sparkles size={17}/> {t.includes}</div>
      </div>}
      {step === 2 && <fieldset className="address" disabled={busy}>
        <div className="privacy" role="group" aria-label={t.delivery}>
          <button type="button" aria-pressed={!draft.private} onClick={() => change({ private: false })}>
            {recipient ? <><Earth/> {t.publicPile}</> : <><Shuffle/> {t.random}</>}
          </button>
          <button type="button" aria-pressed={draft.private} onClick={() => change({ private: true })}><LockKeyhole/> {t.privateLink}</button>
        </div>
        {random ? <div className="random-delivery">
          <span className="kicker"><Sparkles size={17}/> {t.anonymousGift}</span>
          <p>{t.randomInfo}</p>
          <p>{t.stayHidden}</p>
        </div> : <>
        {(["to", "from"] as const).map(key => <label key={key}>{key === "to" ? t.to : <>{t.from} <small>{t.optional}</small></>}
          <div className="handle"><input placeholder={key === "to" ? t.anyone : t.anonymous.toLowerCase()} maxLength={31} autoCapitalize="none"
            value={draft[key]} onChange={e => change({ [key]: e.target.value.replace(/^@/, "") })} /></div>
        </label>)}
        <p>{draft.private ? t.privateInfo : t.publicInfo}</p>
        </>}
        <div className="hint"><LockKeyhole size={16}/> {t.opens}</div>
      </fieldset>}
      {error && <p role="alert">{t.errors[error]}</p>}
      <div className="actions">
        <button type="button" className="icon" aria-label={t.back} disabled={busy} onClick={() => go(step - 1)}><ArrowLeft/></button>
        <button type="submit" className="primary" disabled={busy}>{busy ? t.sending : step === 2 && random ? t.sendRandom : step === 2 && draft.private ? t.createLink : t.actions[step]} <ArrowRight/></button>
      </div>
    </form>}
  </div>;
}
