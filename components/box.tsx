"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type CSSProperties } from "react";
import { collection, initialWrap, sameWrap, type Wrap } from "@/lib/gift";
import { paint } from "@/lib/paint";
import { chime } from "@/lib/sound";
import type { theatre } from "@/lib/theatre";
import { useLanguage } from "./language";

export function lightMode() {
  const info = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  return matchMedia("(prefers-reduced-motion: reduce)").matches || (info.deviceMemory ?? 8) <= 2 ||
    (navigator.hardwareConcurrency || 8) <= 2 || !!info.connection?.saveData;
}

export function Box({ wrap, small = false }: { wrap: Wrap; small?: boolean }) {
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { paper, ribbon, pattern, bow } = wrap;
  useLayoutEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c) return;
    const scale = small ? .5 : 1;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    paint(c, { paper, ribbon, pattern, bow });
  }, [paper, ribbon, pattern, bow, small]);
  return <canvas ref={canvas} className="box still" width={small ? 300 : 600} height={small ? 285 : 570}
    role="img" aria-label={t.describe(wrap)}/>;
}

type Props = {
  wrap: Wrap;
  extras?: Wrap[];
  opening?: boolean;
  onCenter?: () => void;
  centerLabel?: string;
};

const solo: Wrap[] = [];

export function Stage({ wrap, extras = solo, opening = false, onCenter, centerLabel }: Props) {
  const { t } = useLanguage();
  const layer = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof theatre> | null>(null);
  const { paper, pattern, ribbon, bow } = wrap;
  const latest = useRef({ wrap, extras, opening });
  const drag = useRef<{ x: number; last: number; time: number; moved: boolean } | null>(null);
  const pendingSpin = useRef<number | null>(null);
  const [mode, setMode] = useState<"loading" | "still" | "reduced" | "3d">("loading");
  const ready = mode === "3d";
  const reduced = mode === "reduced";
  const poster = (mode === "loading" || reduced) && extras === collection && sameWrap(wrap, initialWrap);

  useEffect(() => {
    if (!extras.length) pendingSpin.current = null;
    latest.current = { wrap: { paper, pattern, ribbon, bow }, extras, opening };
    scene.current?.update(latest.current);
  }, [paper, pattern, ribbon, bow, extras, opening]);

  useEffect(() => {
    const canvas = layer.current!;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    function reset() {
      generation++;
      drag.current = null;
      scene.current?.dispose();
      scene.current = null;
      setMode(preference.matches ? "reduced" : "still");
    }
    async function setup() {
      reset();
      const version = generation;
      if (lightMode() || !window.WebGL2RenderingContext) return;
      try {
        const context = canvas.getContext("webgl2", { alpha: true, antialias: true, powerPreference: "low-power" });
        if (!context || context.isContextLost()) return;
        setMode("loading");
        const { theatre } = await import("@/lib/theatre");
        if (version !== generation) return;
        scene.current = theatre(context, () => {
          if (version === generation) setMode("3d");
        });
        scene.current.update(latest.current);
        if (pendingSpin.current !== null) {
          scene.current.spin(pendingSpin.current, 11);
          pendingSpin.current = null;
        }
      } catch {
        if (version === generation) reset();
      }
    }
    function lost(event: Event) { event.preventDefault(); reset(); }
    void setup();
    preference.addEventListener("change", setup);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", setup);
    return () => {
      generation++;
      scene.current?.dispose();
      scene.current = null;
      preference.removeEventListener("change", setup);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", setup);
    };
  }, []);

  function start(e: PointerEvent<HTMLDivElement>) {
    if (!scene.current || opening || !e.isPrimary || e.button !== 0) return;
    (e.target as Element).setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, last: e.clientX, time: e.timeStamp, moved: false };
    const parcel = (e.target as Element).closest<HTMLButtonElement>(".parcel");
    scene.current.grab(Number(parcel?.dataset.index ?? 0));
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    if (!scene.current || !drag.current || !e.isPrimary) return;
    const d = drag.current;
    if (Math.abs(e.clientX - d.x) > 5) d.moved = true;
    const rotation = (e.clientX - d.last) * 8 / e.currentTarget.offsetWidth;
    scene.current.turn(rotation, e.timeStamp - d.time);
    d.last = e.clientX;
    d.time = e.timeStamp;
  }
  function release(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || !scene.current) return;
    scene.current.release(!!drag.current?.moved && e.timeStamp - drag.current.time <= 100);
    if (!drag.current?.moved) drag.current = null;
  }
  function hover(index: number) {
    scene.current?.hover(index);
  }
  function select(index: number, pointer: boolean, button: HTMLButtonElement) {
    if ((pointer && drag.current?.moved) || opening) return;
    if (!index && onCenter) return onCenter();
    chime(index + 1);
    if (scene.current) scene.current.spin(index, 11);
    else if (mode === "loading") pendingSpin.current = index;
    else if (!reduced) {
      button.querySelector(".box")?.animate([
        { transform: "none" }, { transform: "translateY(-13%) rotate(-10deg)" },
        { transform: "translateY(-4%) rotate(6deg)" }, { transform: "none" },
      ], { duration: 520, easing: "ease-out" });
    }
  }
  return <div className={`stage ${extras.length ? "collection" : "single"} ${reduced || mode === "still" ? "quiet" : ""}`}>
    <div className="scene" data-mode={ready ? "3d" : "simple"} onPointerDown={start} onPointerMove={move}
      onPointerUp={release} onPointerCancel={release} onPointerLeave={() => hover(-1)}>
      <div className="floor-shadow" aria-hidden/>
      <canvas ref={layer} className="theatre" aria-hidden/>
      {!ready && <div className={poster ? "collection-poster" : "plinth"} aria-hidden/>}
      {[wrap, ...extras].map((style, i) => <button key={i} type="button"
        className={`parcel parcel-${i}`} data-index={i} aria-label={`${!i && centerLabel ? centerLabel : t.spin}: ${t.describe(style)}`}
        disabled={opening || (i ? reduced : !ready && !onCenter)}
        onPointerEnter={() => hover(i)} onPointerLeave={() => hover(-1)}
        onClick={e => select(i, e.detail !== 0, e.currentTarget)}
        onKeyDown={e => {
          if (scene.current && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
            e.preventDefault();
            scene.current.spin(i, e.key === "ArrowLeft" ? -5 : 5);
          }
        }}>
        {!ready && !poster && <Box wrap={style} small={i > 0}/>}
      </button>)}
    </div>
    {extras.length > 0 && <span className="gesture">{reduced ? t.tapBig : ready ? t.gestures : t.tapSmall}</span>}
  </div>;
}

export const Flurries = memo(function Flurries() {
  return <div className="flurries" aria-hidden>{Array.from({ length: 28 }, (_, i) =>
    <i key={i} style={{
      "--x": `${(i * 31 + 2) % 99}%`, "--y": `${(i * 61) % 97}%`,
      "--size": `${i % 7 === 0 ? 7 : 2 + i % 3}px`, "--duration": `${9 + (i * 7) % 13}s`,
      "--delay": `-${(i * 39) % 190 / 10}s`,
    } as CSSProperties}/>)}</div>;
});
