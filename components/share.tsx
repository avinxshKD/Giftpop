"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { useLanguage } from "./language";

export function Share({ path, text }: { path: string; text: string }) {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState<"url" | "message" | null>(null);
  async function copy() {
    const url = location.origin + path;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch { setManual("url"); }
  }
  async function share() {
    const url = location.origin + path;
    try {
      if (navigator.share) await navigator.share({ title: "Giftpop", text, url });
      else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setManual("message");
      }
    } catch (error) {
      if ((error as Error).name !== "AbortError") setManual("message");
    }
  }
  return <div>
    <div className="share">
      <button className="primary" type="button" onClick={share}><Share2 size={19}/> {t.share}</button>
      <button className="secondary" type="button" onClick={copy}>
        {copied ? <><Check/> {t.copied}</> : <><Copy size={18}/> {t.copy}</>}
      </button>
    </div>
    {manual && <label className="manual">{t.manual}
      <input value={`${manual === "message" ? `${text} ` : ""}${location.origin}${path}`} readOnly onFocus={e => e.target.select()}/>
    </label>}
  </div>;
}
