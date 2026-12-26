"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { Gift, Inbox, X } from "lucide-react";
import { InboxForm } from "./inbox-form";
import { useLanguage } from "./language";

export function ReceiveGift({ hasInbox }: { hasInbox: boolean }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    dialog.current?.querySelector("input")?.focus();
  }, [open]);

  function focusAfterSignup(link: HTMLAnchorElement | null) {
    if (!link || !open) return;
    link.focus();
    setOpen(false);
  }

  function dismiss() {
    if (pending) return;
    dialog.current?.close();
    setOpen(false);
  }

  if (hasInbox) return <Link ref={focusAfterSignup} href="/inbox" prefetch={false} className="secondary">
    <Inbox size={19}/>{t.viewMyGifts}
  </Link>;

  return <>
    <button className="secondary" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <Gift size={19}/>{t.receiveGift}
    </button>
    {open && <dialog ref={dialog} aria-labelledby="receive-title"
      onCancel={event => { event.preventDefault(); dismiss(); }}
      onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <section>
        <button type="button" className="close icon" disabled={pending} onClick={dismiss} aria-label={t.close}><X/></button>
        <h2 id="receive-title">{t.receiveGift}</h2>
        <InboxForm compact pending={pending} startTransition={startTransition}/>
      </section>
    </dialog>}
  </>;
}
