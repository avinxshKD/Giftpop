"use client";

import { useState, type FormEvent, type TransitionStartFunction } from "react";
import { useRouter } from "next/navigation";
import { Gift, RefreshCw } from "lucide-react";
import { useLanguage } from "./language";
import type { ErrorKey } from "@/lib/i18n";

export function InboxForm({ active, pending, startTransition, compact, older }: {
  active?: boolean; pending: boolean; startTransition: TransitionStartFunction; compact?: boolean; older?: boolean;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [error, setError] = useState<ErrorKey | "">("");
  const signup = active === undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const body = signup ? { name: new FormData(event.currentTarget).get("name") } : { active: !active };
    setError("");
    startTransition(async () => {
      try {
        const res = await fetch("/api/inbox", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
        });
        if (!res.ok && res.status !== 409) {
          setError(res.status === 400 ? "invalidName" : res.status === 404 ? "missing" : res.status === 429 ? "busy" : "inbox");
          return;
        }
        router.refresh();
      } catch { setError("connection"); }
    });
  }

  return <form className="inbox-form" method="post" onSubmit={submit}>
    {signup ? <>
      <p>{t.optIn}</p>
      <label>{t.displayName}
        <input required name="name" className="handle" placeholder="Alex" autoComplete="off" maxLength={30}
          readOnly={pending} aria-invalid={error === "invalidName"} onChange={() => setError("")}/>
      </label>
    </> : <>
      <p>{active ? t.active : t.paused}</p>
      <button type="button" className="text-link" disabled={pending}
        onClick={() => older ? router.push("/inbox") : router.refresh()}><RefreshCw size={16}/> {t.refresh}</button>
    </>}
    <p className="inbox-info">{compact ? t.receiveInfo : t.inboxInfo}</p>
    {error && <p role="alert">{t.errors[error]}</p>}
    <button type="submit" className={active ? "secondary" : "primary"} disabled={pending}>
      {pending ? t.saving : active ? t.pause : <><Gift size={19}/>{signup ? t.start : t.resume}</>}
    </button>
  </form>;
}
