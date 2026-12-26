"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import { InboxForm } from "./inbox-form";
import { InboxRecovery } from "./inbox-recovery";

export function InboxSettings({ inbox, older }: {
  inbox: { active: boolean; hasRecovery: boolean } | null; older: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!inbox?.active || older) return;
    const refresh = () => { if (!document.hidden) router.refresh(); };
    const interval = setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(interval); window.removeEventListener("focus", refresh); };
  }, [router, inbox?.active, older]);

  return <div className="inbox-settings">
    <InboxForm active={inbox?.active} older={older} pending={pending} startTransition={startTransition}/>
    <InboxRecovery inbox={inbox} disabled={pending}/>
  </div>;
}
