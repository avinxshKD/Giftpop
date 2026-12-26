"use client";

import { useEffect, useState } from "react";
import { LockKeyhole, Sparkles } from "lucide-react";
import { useLanguage } from "./language";

export function useMidnight() {
  const [seconds, setSeconds] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((new Date(2027, 0, 1).getTime() - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    window.addEventListener("focus", tick);
    return () => { clearInterval(timer); window.removeEventListener("focus", tick); };
  }, []);
  return seconds;
}

export function Countdown({ seconds }: { seconds: number | null }) {
  const { t } = useLanguage();
  if (seconds === 0) return <div className="kicker"><Sparkles size={18}/> {t.happy}</div>;
  return <div className="countdown">
    <div className="hint"><LockKeyhole size={16}/> {t.countdown}</div>
    <div className="timer" role="timer">
      {t.units.map((label, i) => <span key={label}>
        <b>{seconds === null ? "–" : String(Math.floor(seconds / [86400, 3600, 60, 1][i]) % [Infinity, 24, 60, 60][i]).padStart(2, "0")}</b>
        {label}
      </span>)}
    </div>
  </div>;
}

export function PileClock() {
  return <Countdown seconds={useMidnight()}/>;
}
