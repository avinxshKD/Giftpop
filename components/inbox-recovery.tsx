"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Eye, EyeOff, KeyRound, LockKeyhole, X } from "lucide-react";
import { useLanguage } from "./language";

type Action = "create" | "replace" | "remove" | "restore";

export function InboxRecovery({ inbox, disabled }: { inbox: { hasRecovery: boolean } | null; disabled: boolean }) {
  const { t } = useLanguage();
  const r = t.recovery;
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();
  const [code, setCode] = useState("");
  const [visible, setVisible] = useState(false);
  const [copyState, setCopyState] = useState<"copied" | "manual" | null>(null);
  const [error, setError] = useState<"invalid" | "changed" | "connection" | "busy" | null>(null);
  const [notice, setNotice] = useState<"restored" | "removed" | null>(null);

  function dismiss() {
    // A background tab can defer the native close event until its next painted frame.
    if (input.current) input.current.value = "";
    dialog.current?.close();
    setCode("");
    setVisible(false);
    setCopyState(null);
    setError(null);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch { setCopyState("manual"); }
  }

  function submit(action: Action) {
    if (pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch("/api/inbox/recovery", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify(action === "restore" ? { action, code: input.current?.value } : { action }),
        });
        if (!response.ok) {
          setError(response.status === 400 ? "invalid" : response.status === 404 || response.status === 409 ? "changed" : response.status === 429 ? "busy" : "connection");
          return;
        }
        if (action === "create" || action === "replace") {
          setCode((await response.json()).code);
        } else {
          dismiss();
          setNotice(action === "restore" ? "restored" : "removed");
        }
        router.refresh();
      } catch { setError("connection"); }
    });
  }

  return <div className="recovery">
    {notice && inbox && <p className="inbox-info" role="status">{r[notice]}</p>}
    <button type="button" className="text-link" disabled={disabled || pending} aria-haspopup="dialog"
      onClick={() => { setNotice(null); dialog.current?.showModal(); input.current?.focus(); }}>
      <KeyRound/>{!inbox ? r.restore : inbox.hasRecovery ? r.manage : r.setup}
    </button>
    <dialog ref={dialog} aria-labelledby="recovery-title"
      onCancel={event => { event.preventDefault(); if (!pending) dismiss(); }}>
      <section>
        <button type="button" className="close icon" disabled={pending} onClick={dismiss} aria-label={t.close}><X/></button>
        <h2 id="recovery-title">{!inbox ? r.restore : code ? r.save : r.title}</h2>
        {!inbox ? <form method="post" onSubmit={event => { event.preventDefault(); submit("restore"); }}>
          <p>{r.how}</p>
          <div>
            <label htmlFor="recovery-input">{r.title}</label>
            <div className="handle">
              <input id="recovery-input" ref={input} type={visible ? "text" : "password"} required maxLength={80}
                autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                onChange={() => setError(null)} aria-invalid={error === "invalid"} disabled={pending}/>
              <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? r.hide : r.show}>
                {visible ? <EyeOff size={19}/> : <Eye size={19}/>}
              </button>
            </div>
          </div>
          <button className="primary" type="submit" disabled={pending}>{pending ? t.saving : r.restore}</button>
        </form> : code ? <>
          <p>{r.once}</p>
          <code translate="no">{code}</code>
          <div className="hint"><LockKeyhole size={17}/>{r.warning}</div>
          <button type="button" className="primary" onClick={copy}>
            {copyState === "copied" ? <><Check size={19}/>{t.copied}</> : <><Copy size={18}/>{r.copy}</>}
          </button>
          {copyState === "manual" && <p className="inbox-info" role="status">{r.manual}</p>}
          <button type="button" className="text-link" disabled={pending} onClick={dismiss}>{r.done}</button>
        </> : <>
          <p>{inbox.hasRecovery ? r.active : r.intro}</p>
          <div className="hint"><LockKeyhole size={17}/>{r.warning}</div>
          <button type="button" className="primary" disabled={pending} onClick={() => submit(inbox.hasRecovery ? "replace" : "create")}>
            {pending ? t.saving : inbox.hasRecovery ? r.replace : r.create}
          </button>
          {inbox.hasRecovery && <button type="button" className="text-link" disabled={pending} onClick={() => submit("remove")}>{r.remove}</button>}
        </>}
        {error && <p role="alert">{error === "connection" || error === "busy" ? t.errors[error] : r[error]}</p>}
      </section>
    </dialog>
  </div>;
}
