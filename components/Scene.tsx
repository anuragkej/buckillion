import { useEffect, useRef } from "react";
import { tokenDrop } from "@/lib/feel";
import { MAX_METERS, zoneForDepth } from "@/lib/scoring";

export function Scene({ depth, plunge }: { depth: number; plunge: number }) {
  const zone = zoneForDepth(depth);
  const drop = tokenDrop(depth);
  const scale = 1 + (Math.min(Math.max(depth, 0), MAX_METERS) / MAX_METERS) * 0.18;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || plunge === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (document.documentElement.classList.contains("reduce-motion")) return;
    el.classList.remove("world-plunge");
    void el.offsetWidth;
    el.classList.add("world-plunge");
  }, [plunge]);

  return (
    <div ref={root} className={`scene zone-${zone.id}`} aria-hidden="true">
      <div className="sky" />
      <div className="sun" />
      <div className="cloud cloud-a" />
      <div className="cloud cloud-b" />
      <div className="cloud cloud-c" />
      {zone.id === "cdeck" && (
        <>
          <Tree />
          <Horseshoe />
        </>
      )}
      {zone.id === "oval" && <Oval />}
      {zone.id === "stacks" && <Stacks />}
      {zone.id === "chimes" && <Tower />}
      {zone.id === "tunnels" && (
        <>
          <Pipes />
          <div className="steam steam-a" />
          <div className="steam steam-b" />
        </>
      )}
      <div className="token" style={{ transform: `translate3d(0, ${drop}vh, 0) scale(${scale})` }} />
    </div>
  );
}

function Tree() {
  return (
    <svg className="tree" width="54" height="78" viewBox="0 0 54 78">
      <rect x="24" y="40" width="8" height="38" fill="#6b4423" />
      <circle cx="27" cy="28" r="22" fill="#2f6b3c" />
      <circle cx="16" cy="24" r="6" fill="#3e8a4e" />
      <circle cx="34" cy="18" r="5" fill="#8d4e22" />
    </svg>
  );
}

function Horseshoe() {
  return (
    <svg className="horseshoe" viewBox="0 0 320 120">
      <rect x="18" y="28" width="284" height="18" fill="#d9dde3" />
      <rect x="18" y="46" width="284" height="58" fill="#9a0000" />
      <rect x="36" y="54" width="248" height="42" fill="#6e0000" />
      <path d="M70 62 h180 v28 h-180 z" fill="#c9b48a" />
      <rect x="148" y="70" width="24" height="12" fill="#bb0000" />
      <rect x="70" y="82" width="180" height="3" fill="#f4f0e6" opacity="0.7" />
      <rect x="150" y="18" width="20" height="14" fill="#bb0000" />
    </svg>
  );
}

function Oval() {
  return (
    <svg className="horseshoe" viewBox="0 0 320 120">
      <ellipse cx="160" cy="78" rx="120" ry="28" fill="#1f6b3a" />
      <ellipse cx="160" cy="78" rx="78" ry="16" fill="#2f8a4c" />
      <rect x="40" y="48" width="10" height="36" fill="#6b4423" />
      <circle cx="45" cy="40" r="16" fill="#24663a" />
      <rect x="270" y="50" width="10" height="34" fill="#6b4423" />
      <circle cx="275" cy="42" r="16" fill="#24663a" />
    </svg>
  );
}

function Stacks() {
  return (
    <svg className="stacks" viewBox="0 0 320 140">
      <rect x="70" y="20" width="180" height="100" fill="#1c2438" stroke="#8ea0b8" strokeWidth="3" />
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 6 }, (_, col) => (
          <rect
            key={`${row}-${col}`}
            x={86 + col * 26}
            y={32 + row * 16}
            width="16"
            height="10"
            fill={col % 2 === 0 ? "#f0c14a" : "#9ad7ff"}
            opacity="0.85"
          />
        )),
      )}
    </svg>
  );
}

function Tower() {
  return (
    <svg className="tower" viewBox="0 0 320 150">
      <rect x="138" y="18" width="44" height="110" fill="#8d877c" />
      <polygon points="138,18 160,2 182,18" fill="#5c574e" />
      <rect x="152" y="36" width="16" height="16" fill="#f0c14a" />
      <rect x="120" y="120" width="80" height="16" fill="#6e6a62" />
    </svg>
  );
}

function Pipes() {
  return (
    <svg className="pipes" viewBox="0 0 320 140">
      <rect x="20" y="70" width="280" height="16" fill="#6a5344" />
      <rect x="20" y="98" width="280" height="10" fill="#8a6a48" />
      <rect x="60" y="30" width="14" height="70" fill="#6a5344" />
      <rect x="150" y="40" width="14" height="60" fill="#8a6a48" />
      <rect x="230" y="24" width="14" height="76" fill="#6a5344" />
      <circle cx="67" cy="28" r="8" fill="#ffd7a8" opacity="0.8" />
    </svg>
  );
}
