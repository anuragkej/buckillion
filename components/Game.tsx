"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { FinishBurst, Plunge } from "@/components/Plunge";
import { Scene } from "@/components/Scene";
import { dailyForDate, formatCountdown, isPreviewDate, nextReset } from "@/lib/daily";
import { haptic, prefersReducedMotion } from "@/lib/feel";
import { promptById } from "@/lib/content";
import { applyLiveFacts, FALLBACK_FACTS, factsAreValid, type LiveFacts } from "@/lib/liveFacts";
import { normalize } from "@/lib/matcher";
import { depthForPoints, formatMeters, zoneForDepth, bearingForScore, ZONES, BEARINGS, MAX_METERS } from "@/lib/scoring";
import { buildShareText } from "@/lib/share";
import { playTone, primeAudio } from "@/lib/sound";
import {
  emptySave,
  loadSave,
  scoreOf,
  statsFor,
  writeSave,
  type SaveFile,
  type SavedAnswer,
  type SavedRun,
} from "@/lib/storage";
import { TIER_ORDER, tierMeta } from "@/lib/tiers";
import { judgeGuess, type PendingCorrection } from "@/lib/turn";
import type { Prompt, TierId } from "@/lib/types";

type Phase = "start" | "countdown" | "prompt" | "feedback" | "results";
type Daily = ReturnType<typeof dailyForDate>;

const ROUND_MS = 25_000;

export function Game() {
  const [daily, setDaily] = useState<Daily | null>(null);
  const [save, setSave] = useState<SaveFile | null>(null);
  const [run, setRun] = useState<SavedRun | null>(null);
  const [phase, setPhase] = useState<Phase>("start");
  const [count, setCount] = useState(3);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeBad, setNoticeBad] = useState(false);
  const [pending, setPending] = useState<PendingCorrection | null>(null);
  const [menu, setMenu] = useState(false);
  const [how, setHow] = useState(false);
  const [catchIndex, setCatchIndex] = useState<number | null>(null);
  const [catchQuery, setCatchQuery] = useState("");
  const [catchTier, setCatchTier] = useState<TierId | "all">("all");
  const [copied, setCopied] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [facts, setFacts] = useState<LiveFacts>(FALLBACK_FACTS);
  const [now, setNow] = useState<number | null>(null);
  const [plunge, setPlunge] = useState(0);
  const [shake, setShake] = useState(0);
  const [draftEpoch, setDraftEpoch] = useState(0);

  const saveRef = useRef(save);
  const runRef = useRef(run);
  const draftRef = useRef("");
  const pendingRef = useRef(pending);
  const resolving = useRef(false);
  const gameRef = useRef<HTMLDivElement>(null);
  saveRef.current = save;
  runRef.current = run;
  pendingRef.current = pending;

  useEffect(() => {
    setMounted(true);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotion = () => {
      document.documentElement.classList.toggle("reduce-motion", motion.matches || Boolean(saveRef.current?.settings.reduceMotion));
    };
    syncMotion();
    motion.addEventListener("change", syncMotion);
    const vv = window.visualViewport;
    const syncKeyboard = () => {
      if (!vv) return;
      const overlap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty("--kb", `${overlap}px`);
    };
    syncKeyboard();
    vv?.addEventListener("resize", syncKeyboard);
    vv?.addEventListener("scroll", syncKeyboard);
    const loaded = loadSave();
    const base = dailyForDate(new Date());
    const today = { ...base, prompts: applyLiveFacts(base.prompts, FALLBACK_FACTS) };
    const existing = loaded.runs[today.dateKey];
    setSave(loaded);
    setDaily(today);
    if (existing && existing.phase !== "done") {
      const expired =
        existing.phase === "prompt" &&
        existing.promptStartedAt !== null &&
        existing.promptStartedAt + ROUND_MS <= Date.now();
      if (expired) {
        const prompt = today.prompts[existing.answers.length];
        const judged = prompt ? judgeGuess(prompt, "", null, true) : null;
        if (judged && judged.type === "score") {
          const next = withAnswer(existing, judged.answer);
          const updated = putRun(loaded, next);
          writeSave(updated);
          setSave(updated);
          setRun(next);
          setPhase("feedback");
          return;
        }
      }
      setRun(existing);
    }
    setNow(Date.now());
    void fetch("/api/facts")
      .then((response) => response.json())
      .then((body: LiveFacts) => {
        if (!factsAreValid(body)) return;
        setFacts(body);
        setDaily((current) => {
          if (!current) return current;
          const fresh = dailyForDate(new Date());
          return { ...fresh, prompts: applyLiveFacts(fresh.prompts, body) };
        });
      })
      .catch(() => undefined);
    return () => {
      motion.removeEventListener("change", syncMotion);
      vv?.removeEventListener("resize", syncKeyboard);
      vv?.removeEventListener("scroll", syncKeyboard);
    };
  }, []);

  useEffect(() => {
    if (phase !== "countdown" || !runRef.current) return;
    let ticks = 3;
    setCount(3);
    const id = window.setInterval(() => {
      ticks -= 1;
      if (ticks > 0) {
        setCount(ticks);
        return;
      }
      window.clearInterval(id);
      const current = runRef.current;
      if (!current || current.phase === "done") return;
      const next: SavedRun = { ...current, phase: "prompt", promptStartedAt: Date.now() };
      commit(next);
      clearDraft();
      setPending(null);
      setNotice(null);
      resolving.current = false;
      setPhase("prompt");
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase, run?.answers.length]);

  useEffect(() => {
    if (phase !== "prompt" || !run?.promptStartedAt) return;
    const deadline = run.promptStartedAt + ROUND_MS;
    const timeout = window.setTimeout(() => resolveTimeout(), Math.max(0, deadline - Date.now()));
    const onVis = () => {
      if (document.visibilityState === "visible" && Date.now() >= deadline) resolveTimeout();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [phase, run?.promptStartedAt, run?.answers.length]);

  useEffect(() => {
    const playing = phase === "countdown" || phase === "prompt" || phase === "feedback";
    document.documentElement.classList.toggle("playing", playing);
  }, [phase]);

  useEffect(() => {
    if (phase !== "results" && phase !== "start") return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  function commit(next: SavedRun) {
    const current = saveRef.current;
    if (!current) return;
    const updated = putRun(current, next);
    saveRef.current = updated;
    runRef.current = next;
    setSave(updated);
    setRun(next);
    writeSave(updated);
  }

  function currentPrompt(): Prompt | null {
    if (!daily || !run) return null;
    return daily.prompts[run.answers.length] ?? null;
  }

  function begin() {
    if (!saveRef.current || !daily) return;
    primeAudio();
    const existing = saveRef.current.runs[daily.dateKey];
    if (existing?.phase === "done") {
      setRun(existing);
      setPhase("results");
      return;
    }
    if (existing) {
      setRun(existing);
      setPhase(existing.phase === "prompt" || existing.phase === "feedback" ? existing.phase : "countdown");
      return;
    }
    const fresh: SavedRun = {
      puzzleNo: daily.puzzleNo,
      dateKey: daily.dateKey,
      answers: [],
      phase: "countdown",
      promptStartedAt: null,
      finishedAt: null,
      rating: null,
    };
    commit(fresh);
    setPhase("countdown");
  }

  function clearDraft() {
    draftRef.current = "";
    setDraftEpoch((value) => value + 1);
  }

  function submitGuess(fromTimeout: boolean) {
    const prompt = daily?.prompts[runRef.current?.answers.length ?? -1];
    const current = runRef.current;
    if (!prompt || !current || resolving.current) return;
    const judged = judgeGuess(prompt, draftRef.current, pendingRef.current, fromTimeout);
    if (judged.type === "need-text") {
      setShake((value) => value + 1);
      haptic("miss");
      setNoticeBad(true);
      setNotice("Type an answer first.");
      return;
    }
    if (judged.type === "reject") {
      setShake((value) => value + 1);
      haptic("miss");
      setNoticeBad(true);
      setNotice(judged.message);
      return;
    }
    if (judged.type === "confirm") {
      setNoticeBad(false);
      setPending(judged.pending);
      setNotice(judged.message);
      return;
    }
    resolving.current = true;
    const next = withAnswer(current, judged.answer);
    commit(next);
    clearDraft();
    setPending(null);
    setNotice(null);
    setPlunge((value) => value + 1);
    setPhase("feedback");
    haptic(judged.answer.points >= 85 ? "great" : judged.answer.points > 0 ? "hit" : "miss");
    if (saveRef.current?.settings.sound) toneFor(judged.answer.tier);
  }

  function resolveTimeout() {
    if (resolving.current || runRef.current?.phase === "feedback") return;
    submitGuess(true);
  }

  function descend() {
    const current = runRef.current;
    if (!current) return;
    resolving.current = false;
    if (current.answers.length >= 7) {
      const done: SavedRun = {
        ...current,
        phase: "done",
        finishedAt: new Date().toISOString(),
        promptStartedAt: null,
      };
      commit(done);
      haptic("finish");
      setPhase("results");
      return;
    }
    const next: SavedRun = { ...current, phase: "countdown", promptStartedAt: null };
    commit(next);
    setPhase("countdown");
  }

  function share(mode: "copy" | "system") {
    if (!run || !daily) return;
    const text = shareText(run, daily);
    const canSystem = mode === "system" && typeof navigator !== "undefined" && typeof navigator.share === "function";
    if (canSystem) {
      void navigator.share({ title: "Buckillion", text }).catch(() => copyText(text));
      return;
    }
    copyText(text);
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.left = "-9999px";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  function rate(value: number) {
    if (!run) return;
    commit({ ...run, rating: value });
  }

  function updateSettings(patch: Partial<SaveFile["settings"]>) {
    const current = saveRef.current;
    if (!current) return;
    const updated = { ...current, settings: { ...current.settings, ...patch } };
    saveRef.current = updated;
    setSave(updated);
    writeSave(updated);
  }

  function erase() {
    if (!window.confirm("Erase this browser's dives and stats?")) return;
    const fresh = emptySave();
    writeSave(fresh);
    saveRef.current = fresh;
    setSave(fresh);
    setRun(null);
    setPhase("start");
    setMenu(false);
  }

  const score = run ? scoreOf(run) : 0;
  const depth = depthForPoints(score);
  const zone = zoneForDepth(phase === "start" ? 0 : depth);
  const prompt = phase === "countdown" || phase === "prompt" ? currentPrompt() : null;
  const last = run && run.answers.length > 0 ? run.answers[run.answers.length - 1] : null;
  const stats = save && daily ? statsFor(save, daily.dateKey) : null;
  const todayRun = save && daily ? save.runs[daily.dateKey] : undefined;
  const finished = todayRun?.phase === "done";
  const inProgress = Boolean(todayRun && todayRun.phase !== "done");
  const reduce = save?.settings.reduceMotion ?? false;

  return (
    <div ref={gameRef} className={`game ${reduce ? "reduce-motion" : ""}`}>
      <Scene depth={phase === "start" ? 0 : depth} plunge={plunge} />
      {(phase === "prompt" || phase === "countdown" || phase === "feedback") && <DepthRuler depth={depth} />}
      <div className={`shell ${phase === "start" ? "is-start" : "is-playing"}`}>
        <div className={`topbar ${phase === "start" ? "" : "play-top"}`}>
          <button className="icon-btn" type="button" aria-label="Menu" onClick={() => setMenu(true)}>
            ☰
          </button>
          <button
            className="icon-btn"
            type="button"
            aria-label={save?.settings.sound ? "Sound on" : "Sound off"}
            aria-pressed={save?.settings.sound ?? false}
            onClick={() => updateSettings({ sound: !save?.settings.sound })}
          >
            <span style={{ opacity: save?.settings.sound ? 1 : 0.35 }}>♪</span>
          </button>
        </div>
        {phase !== "start" && (
          <Hud score={score} depth={depth} zoneName={zone.name} index={run?.answers.length ?? 0} active={phase !== "feedback"} />
        )}

        {phase === "start" && (
          <Start
            mounted={mounted}
            puzzleNo={daily?.puzzleNo ?? null}
            preview={daily ? isPreviewDate(daily.dateKey) : false}
            finished={Boolean(finished)}
            inProgress={inProgress}
            finishedScore={finished && todayRun ? scoreOf(todayRun) : 0}
            stats={stats}
            countdown={now === null ? null : formatCountdown(nextReset(new Date(now)).getTime() - now)}
            onBegin={begin}
            onHow={() => setHow(true)}
            updatedAsOf={facts.updatedAsOf}
          />
        )}

        {(phase === "countdown" || phase === "prompt" || phase === "feedback") && run && (prompt || last) && (
          <Play
            phase={phase}
            count={count}
            index={phase === "feedback" ? Math.max(0, run.answers.length - 1) : run.answers.length}
            prompt={phase === "feedback" && last ? promptById(last.promptId) : prompt!}
            draftRef={draftRef}
            draftEpoch={draftEpoch}
            notice={notice}
            noticeBad={noticeBad}
            confirming={Boolean(pending)}
            shake={shake}
            startedAt={phase === "prompt" ? run.promptStartedAt : null}
            gameRef={gameRef}
            feedback={phase === "feedback" ? last : null}
            finalRound={run.answers.length >= 7}
            onEdit={(value) => {
              draftRef.current = value;
              if (pendingRef.current && normalize(value) !== normalize(pendingRef.current.typed)) {
                setPending(null);
                setNotice(null);
              }
            }}
            onSubmit={() => submitGuess(false)}
            onNext={descend}
          />
        )}
        {phase === "feedback" && last && <Plunge key={`${last.promptId}-${plunge}`} answer={last} />}
        {phase === "results" && <FinishBurst />}

        {phase === "results" && run && daily && (
          <Results
            run={run}
            stats={stats}
            countdown={now === null ? "--:--:--" : formatCountdown(nextReset(new Date(now)).getTime() - now)}
            copied={copied}
            sharePreview={shareText(run, daily)}
            onCopy={() => share("copy")}
            onSystem={() => share("system")}
            onCatch={(index) => {
              setCatchIndex(index);
              setCatchQuery("");
              setCatchTier("all");
            }}
            onRate={rate}
          />
        )}
      </div>

      {menu && save && (
        <Modal title="Menu" onClose={() => setMenu(false)}>
          <div className="menu-list">
            <button className="btn" type="button" onClick={() => { setMenu(false); setHow(true); }}>How to play</button>
            <button className="btn" type="button" onClick={() => updateSettings({ sound: !save.settings.sound })}>
              Sound {save.settings.sound ? "on" : "off"}
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => {
                const next = !save.settings.reduceMotion;
                updateSettings({ reduceMotion: next });
                document.documentElement.classList.toggle("reduce-motion", next || prefersReducedMotion());
              }}
            >
              Motion {save.settings.reduceMotion ? "reduced" : "on"}
            </button>
            <button className="btn" type="button" onClick={erase}>Erase local dives</button>
            {phase !== "start" && (
              <button className="btn ghost" type="button" onClick={() => { setMenu(false); setPhase(finished || run?.phase === "done" ? "results" : "start"); }}>
                Close
              </button>
            )}
          </div>
        </Modal>
      )}

      {how && (
        <Modal title="How to play" onClose={() => setHow(false)}>
          <ol className="fine" style={{ textAlign: "left", paddingLeft: 18 }}>
            <li>Seven prompts. Everyone gets the same ones today.</li>
            <li>25 seconds, one answer. A typo can be corrected before you confirm it.</li>
            <li>If it is not on the list, try again until the clock hits zero.</li>
            <li>Obvious answers sink a little. Rare ones sink a lot. 1 point is 10 meters. 700 points is the floor.</li>
            <li>One scored descent a day. The next one starts at midnight, New York time.</li>
          </ol>
          <p className="fine">
            Tiers, from the sidewalk to the legend: Squirrel, Too Clever, Buckeye, Gold Pants, Chime, One in a Buckillion.
          </p>
        </Modal>
      )}

      {catchIndex !== null && run && daily && (
        <Catch
          prompt={daily.prompts[catchIndex]}
          answer={run.answers[catchIndex]}
          index={catchIndex}
          query={catchQuery}
          tier={catchTier}
          onQuery={setCatchQuery}
          onTier={setCatchTier}
          onClose={() => setCatchIndex(null)}
        />
      )}
    </div>
  );
}

function putRun(save: SaveFile, run: SavedRun): SaveFile {
  return { ...save, runs: { ...save.runs, [run.dateKey]: run } };
}

function withAnswer(run: SavedRun, answer: SavedAnswer): SavedRun {
  return { ...run, answers: [...run.answers, answer], phase: "feedback", promptStartedAt: null };
}

function toneFor(tier: TierId) {
  const meta = tierMeta(tier);
  switch (meta.id) {
    case "miss":
      playTone(140, 0.18, "sawtooth");
      return;
    case "squirrel":
      playTone(330, 0.12);
      return;
    case "tooClever":
      playTone(370, 0.12);
      return;
    case "buckeye":
      playTone(480, 0.14);
      return;
    case "goldPants":
      playTone(560, 0.16);
      return;
    case "chime":
      playTone(660, 0.16, "triangle");
      window.setTimeout(() => playTone(880, 0.18, "triangle"), 120);
      return;
    case "buckillion":
      playTone(523, 0.12, "triangle");
      window.setTimeout(() => playTone(659, 0.12, "triangle"), 110);
      window.setTimeout(() => playTone(784, 0.2, "triangle"), 220);
      return;
    default: {
      const exhaustive: never = meta.id;
      return exhaustive;
    }
  }
}

function shareText(run: SavedRun, daily: Daily): string {
  const origin = typeof window === "undefined" ? "https://buckillion.example" : window.location.origin;
  return buildShareText({
    puzzleNo: run.puzzleNo,
    score: scoreOf(run),
    depth: depthForPoints(scoreOf(run)),
    tiers: run.answers.map((answer) => answer.tier),
    url: origin,
  });
}

function TweenText({ value, format, className = "hud-value" }: { value: number; format: (n: number) => string; className?: string }) {
  const node = useRef<HTMLSpanElement>(null);
  const shown = useRef(value);
  useEffect(() => {
    const el = node.current;
    if (!el) return;
    const from = shown.current;
    const to = value;
    if (prefersReducedMotion() || from === to) {
      shown.current = to;
      el.textContent = format(Math.round(to));
      return;
    }
    const started = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - started) / 820);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (to - from) * eased;
      shown.current = next;
      el.textContent = format(Math.round(next));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [format, value]);
  return (
    <span ref={node} className={className}>
      {format(Math.round(shown.current))}
    </span>
  );
}

function Hud({ score, depth, zoneName, index, active }: { score: number; depth: number; zoneName: string; index: number; active: boolean }) {
  const shown = active ? index : Math.max(0, index - 1);
  return (
    <div className="hud" aria-label="Score and depth">
      <div className="hud-block">
        <span className="hud-label">Depth</span>
        <TweenText value={depth} format={formatMeters} />
        <span className="hud-zone">{zoneName}</span>
      </div>
      <div className="pips" aria-label={`Prompt ${Math.min(shown + 1, 7)} of 7`}>
        {Array.from({ length: 7 }, (_, i) => (
          <span key={i} className={`pip ${i < index ? "on" : ""} ${i === shown ? "now" : ""}`} />
        ))}
      </div>
      <div className="hud-block right">
        <span className="hud-label">Score</span>
        <TweenText value={score} format={formatScore} />
      </div>
    </div>
  );
}

function DepthRuler({ depth }: { depth: number }) {
  const marker = 100 - (Math.min(depth, MAX_METERS) / MAX_METERS) * 100;
  return (
    <div className="ruler" aria-hidden="true">
      {ZONES.map((zone) => (
        <i key={zone.id} style={{ top: `${100 - (zone.minMeters / MAX_METERS) * 100}%` }}>
          {zone.id === "cdeck" ? "C-Deck" : zone.id === "oval" ? "Oval" : zone.id === "stacks" ? "Stacks" : zone.id === "chimes" ? "Chimes" : "Tunnels"}
        </i>
      ))}
      <b style={{ top: `${marker}%` }} />
    </div>
  );
}

function Start({
  mounted,
  puzzleNo,
  preview,
  finished,
  inProgress,
  finishedScore,
  stats,
  countdown,
  onBegin,
  onHow,
  updatedAsOf,
}: {
  mounted: boolean;
  puzzleNo: number | null;
  preview: boolean;
  finished: boolean;
  inProgress: boolean;
  finishedScore: number;
  stats: ReturnType<typeof statsFor> | null;
  countdown: string | null;
  onBegin: () => void;
  onHow: () => void;
  updatedAsOf: string;
}) {
  const label = !mounted ? "Begin descent" : finished ? "View descent" : inProgress ? "Continue descent" : "Begin descent";
  const number = puzzleNo ? String(puzzleNo).padStart(3, "0") : null;
  const kicker = !mounted || !number ? "Today" : preview ? `Preview · Dive no. ${number}` : `Dive no. ${number} · today`;
  return (
    <>
      <div className="sky-title">
        <p className="kicker">{kicker}</p>
        <h1 className="logo">BUCKILLION</h1>
        <p className="tagline">The daily descent</p>
      </div>
      <div className="sheet">
        <p className="lede">7 prompts · 25 seconds each · rarer answers sink deeper</p>
        {finished && (
          <div className="done-card">
            <span className="pixel-label">Today</span>
            <strong>{finishedScore}</strong>
            <span>{formatMeters(depthForPoints(finishedScore))}</span>
          </div>
        )}
        <button className="btn wide" type="button" onClick={onBegin} disabled={!mounted}>
          ▼ {label} ▼
        </button>
        {stats && (
          <p className="stats-row">
            Streak {stats.streak} · played {stats.played} · best {stats.best}
          </p>
        )}
        <p className="fine">Next descent in {countdown ?? "--:--:--"}</p>
        <button className="btn ghost" type="button" onClick={onHow}>How it works</button>
        <p className="footer-note">Fan-made. Not affiliated with The Ohio State University. Facts updated {updatedAsOf}.</p>
      </div>
    </>
  );
}

function formatScore(value: number): string {
  return String(value);
}

function keepFieldFocused(event: { preventDefault: () => void }) {
  event.preventDefault();
}

function Play({
  phase,
  count,
  index,
  prompt,
  draftRef,
  draftEpoch,
  notice,
  noticeBad,
  confirming,
  shake,
  startedAt,
  gameRef,
  feedback,
  finalRound,
  onEdit,
  onSubmit,
  onNext,
}: {
  phase: "countdown" | "prompt" | "feedback";
  count: number;
  index: number;
  prompt: Prompt;
  draftRef: { current: string };
  draftEpoch: number;
  notice: string | null;
  noticeBad: boolean;
  confirming: boolean;
  shake: number;
  startedAt: number | null;
  gameRef: { current: HTMLDivElement | null };
  feedback: SavedAnswer | null;
  finalRound: boolean;
  onEdit: (value: string) => void;
  onSubmit: () => void;
  onNext: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const ringText = useRef<SVGTextElement>(null);
  const [local, setLocal] = useState("");
  const radius = 18;
  const circ = 2 * Math.PI * radius;

  useEffect(() => {
    if (phase !== "prompt") return;
    draftRef.current = "";
    setLocal("");
    const field = inputRef.current;
    if (field && document.activeElement !== field) field.focus({ preventScroll: true });
  }, [draftEpoch, draftRef, phase, prompt.id]);

  useEffect(() => {
    const field = inputRef.current;
    if (!field || shake === 0) return;
    field.classList.remove("shake");
    void field.offsetWidth;
    field.classList.add("shake");
  }, [shake]);

  useEffect(() => {
    if (phase !== "prompt" || !startedAt) return;
    const deadline = startedAt + ROUND_MS;
    let frame = 0;
    const paint = () => {
      const remain = Math.max(0, deadline - Date.now());
      const ratio = Math.min(1, remain / ROUND_MS);
      if (ringRef.current) ringRef.current.style.strokeDashoffset = String(circ * (1 - ratio));
      if (ringText.current) ringText.current.textContent = String(Math.ceil(remain / 1000));
      gameRef.current?.classList.toggle("panic", remain > 0 && remain <= 5000);
      if (remain > 0) frame = requestAnimationFrame(paint);
    };
    frame = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(frame);
      gameRef.current?.classList.remove("panic");
    };
  }, [circ, gameRef, phase, startedAt]);

  const noticeClass = noticeBad ? "notice bad" : confirming ? "notice confirm" : "notice";

  return (
    <>
      <div className="prompt-wrap">
        {feedback ? (
          <FeedbackCard answer={feedback} prompt={prompt} finalRound={finalRound} onNext={onNext} />
        ) : (
          <section className="prompt-card card-swap" key={prompt.id} aria-live="polite">
            <p className="pixel-label" style={{ color: "#9ad7ff" }}>Prompt {index + 1} of 7</p>
            <h2>{prompt.text}</h2>
            <p className="hint">{prompt.hint}</p>
            <p className="hint" style={{ visibility: phase === "countdown" ? "visible" : "hidden" }}>Clock starts in</p>
            <p className="count-num" style={{ visibility: phase === "countdown" ? "visible" : "hidden" }}>{count}</p>
          </section>
        )}
      </div>
      <div className="dock">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (phase === "prompt") onSubmit();
          }}
        >
          <svg className="ring" viewBox="0 0 44 44" aria-label={phase === "prompt" ? "Seconds left" : "Get ready"}>
            <circle className="ring-track" cx="22" cy="22" r={radius} />
            <circle
              ref={ringRef}
              className="ring-value"
              cx="22"
              cy="22"
              r={radius}
              strokeDasharray={`${circ}`}
              strokeDashoffset="0"
            />
            <text ref={ringText} x="22" y="26" textAnchor="middle">{phase === "prompt" ? 25 : count}</text>
          </svg>
          <input
            ref={inputRef}
            className="answer"
            value={local}
            readOnly={phase !== "prompt"}
            maxLength={80}
            enterKeyHint="done"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Your answer"
            placeholder={phase === "prompt" ? "Type one answer" : "Get ready"}
            onChange={(event) => {
              const value = event.target.value;
              setLocal(value);
              onEdit(value);
            }}
          />
          <button className="btn solid" type="submit" disabled={phase !== "prompt"} onPointerDown={keepFieldFocused}>
            Dive
          </button>
        </form>
        <p className={noticeClass} role="status">{notice ?? ""}</p>
      </div>
    </>
  );
}

function FeedbackCard({
  answer,
  prompt,
  finalRound,
  onNext,
}: {
  answer: SavedAnswer;
  prompt: Prompt;
  finalRound: boolean;
  onNext: () => void;
}) {
  const meta = tierMeta(answer.tier);
  const sunk = depthForPoints(answer.points);
  return (
    <section className={`feedback card-swap ${answer.points > 0 ? "hit" : "miss"}`} aria-live="polite">
      <p className="tier-name" style={{ color: meta.color }}>{meta.emoji} {meta.label}</p>
      <p className="quote">{answer.canonical ? `“${answer.canonical}”` : answer.guess ? `“${answer.guess}”` : "No answer"}</p>
      <p className="sink">+{answer.points} pts · sink {formatMeters(sunk)}</p>
      <p className="flavor">{meta.flavor}</p>
      {answer.tier === "buckillion" && <p className="why">{prompt.goldenWhy}</p>}
      <p className="fine">{zoneForDepth(sunk).name}</p>
      <button className="btn" type="button" onPointerDown={keepFieldFocused} onClick={onNext}>
        ▼ {finalRound ? "Surface" : "Descend"} ▼
      </button>
    </section>
  );
}

function Results({
  run,
  stats,
  countdown,
  copied,
  sharePreview,
  onCopy,
  onSystem,
  onCatch,
  onRate,
}: {
  run: SavedRun;
  stats: ReturnType<typeof statsFor> | null;
  countdown: string;
  copied: boolean;
  sharePreview: string;
  onCopy: () => void;
  onSystem: () => void;
  onCatch: (index: number) => void;
  onRate: (value: number) => void;
}) {
  const score = scoreOf(run);
  const depth = depthForPoints(score);
  const bearing = bearingForScore(score);
  const zone = zoneForDepth(depth);
  return (
    <section className="results reveal">
      <p className="kicker" style={{ color: "#9ad7ff", textAlign: "center" }}>Buckillion</p>
      <h2>Dive #{run.puzzleNo} complete</h2>
      <div className="score-hero">
        <TweenText value={score} format={formatScore} className="points" />
        <p className="depth">{formatMeters(depth)} · {zone.name}</p>
        <div className="bearing-name" style={{ color: "#ffd7a8" }}>{bearing.name}</div>
        <p className="fine">{bearing.blurb}</p>
      </div>
      <DiveLog answers={run.answers} />
      <h3 className="pixel-label" style={{ color: "#d5deea" }}>The bearing</h3>
      <ul className="bearing-list">
        {BEARINGS.map((band) => (
          <li key={band.name} className={band.name === bearing.name ? "you" : ""}>
            <span>{band.minPoints}–{band.maxPoints === 700 ? "700" : band.maxPoints}</span>
            <span>{band.name}</span>
            <span>{band.name === bearing.name ? "YOU" : ""}</span>
          </li>
        ))}
      </ul>
      <h3 className="pixel-label" style={{ color: "#d5deea", marginTop: 16 }}>The catch</h3>
      <p className="fine">Tap a round. Answers are listed rarest first.</p>
      <ul className="round-list">
        {run.answers.map((answer, index) => {
          const meta = tierMeta(answer.tier);
          return (
            <li key={`${answer.promptId}-${index}`}>
              <button type="button" onClick={() => onCatch(index)}>
                <span>{index + 1}</span>
                <span>{answer.canonical ?? "Whiff"}</span>
                <span style={{ color: meta.color }}>{meta.label} {answer.points}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {stats && (
        <p className="stats-row">Streak {stats.streak} · played {stats.played} · avg {stats.average} · best {stats.best}</p>
      )}
      <pre className="share-box">{sharePreview}</pre>
      <div className="row-btns">
        <button className="btn solid" type="button" onClick={onCopy}>{copied ? "Copied ✓" : "Copy result"}</button>
        <button className="btn" type="button" onClick={onSystem}>Share</button>
      </div>
      <p className="fine">Rate the descent</p>
      <div className="stars" role="group" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((value) => (
          <button key={value} type="button" className={run.rating === value ? "on" : ""} onClick={() => onRate(value)} aria-label={`${value} of 5`}>
            {value}
          </button>
        ))}
      </div>
      <p className="fine">Next descent in {countdown}</p>
      <p className="footer-note">Fan-made. Not affiliated with The Ohio State University. Prompt sources live with each question in the catch.</p>
    </section>
  );
}

function DiveLog({ answers }: { answers: SavedAnswer[] }) {
  const width = 320;
  const height = 150;
  const top = 16;
  const plot = height - 36;
  const points = answers.map((answer, index) => {
    const meters = depthForPoints(answer.points);
    const x = 24 + index * ((width - 40) / 6);
    const y = top + (meters / MAX_METERS) * plot;
    return { x, y, color: tierMeta(answer.tier).color, index };
  });
  const path = points.map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`).join(" ");
  return (
    <svg className="log" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Dive log, one dot per prompt">
      {ZONES.map((zone) => {
        const y = top + (zone.minMeters / MAX_METERS) * plot;
        return <line key={zone.id} className="log-grid" x1="16" x2={width - 12} y1={y} y2={y} />;
      })}
      <path className="log-line" d={path} />
      {points.map((point) => (
        <g key={point.index}>
          <circle cx={point.x} cy={point.y} r="5" fill={point.color} />
          <text x={point.x} y={height - 6} textAnchor="middle" fill="#9eabba" fontSize="10">{point.index + 1}</text>
        </g>
      ))}
    </svg>
  );
}

function Catch({
  prompt,
  answer,
  index,
  query,
  tier,
  onQuery,
  onTier,
  onClose,
}: {
  prompt: Prompt;
  answer: SavedAnswer | undefined;
  index: number;
  query: string;
  tier: TierId | "all";
  onQuery: (value: string) => void;
  onTier: (tier: TierId | "all") => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const needle = normalize(query);
  const sorted = [...prompt.answers].sort((a, b) => b.points - a.points || a.sharePct - b.sharePct);
  const filtered = sorted.filter((item) => {
    const meta = tierMeta(pointsToTier(item.points));
    if (tier !== "all" && meta.id !== tier) return false;
    if (!needle) return true;
    return item.names.some((name) => normalize(name).includes(needle));
  });

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <div className="sheet-card" role="dialog" aria-modal="true" aria-label="The catch" onClick={(event) => event.stopPropagation()}>
        <p className="pixel-label" style={{ color: "#9ad7ff" }}>The catch · round {index + 1}</p>
        <h3>{prompt.text}</h3>
        <p className="fine">{prompt.hint}</p>
        <p className="gem-note">Gem · {prompt.golden}. {prompt.goldenWhy}</p>
        <input className="search" value={query} placeholder="Search answers" aria-label="Search answers" onChange={(event) => onQuery(event.target.value)} />
        <div className="chips">
          <button type="button" className={tier === "all" ? "on" : ""} onClick={() => onTier("all")}>All {prompt.answers.length}</button>
          {TIER_ORDER.filter((id) => id !== "miss").map((id) => {
            const meta = tierMeta(id);
            const count = prompt.answers.filter((item) => tierMeta(pointsToTier(item.points)).id === id).length;
            if (count === 0) return null;
            return (
              <button key={id} type="button" className={tier === id ? "on" : ""} onClick={() => onTier(id)}>
                {meta.emoji} {count}
              </button>
            );
          })}
        </div>
        <ul className="catch-list">
          {filtered.map((item) => {
            const meta = tierMeta(pointsToTier(item.points));
            const yours = answer?.canonical === item.names[0];
            return (
              <li key={item.names[0]}>
                <div>
                  <strong>{item.names[0]}</strong>
                  {yours && <span className="you-tag">YOU</span>}
                  <div className="fine" style={{ margin: 0 }}>{meta.label} · ~{item.sharePct}%</div>
                  {item.note && <div className="fine">{item.note}</div>}
                </div>
                <span style={{ color: meta.color }}>{item.points}</span>
              </li>
            );
          })}
        </ul>
        <p className="fine">Shares are seeded estimates until real dives are counted. Source: {prompt.source}</p>
        <button className="btn wide" type="button" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

function pointsToTier(points: number): TierId {
  switch (points) {
    case 100:
      return "buckillion";
    case 85:
      return "chime";
    case 60:
      return "goldPants";
    case 30:
      return "buckeye";
    case 15:
      return "tooClever";
    case 10:
      return "squirrel";
    default:
      return "miss";
  }
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <div className="sheet-card" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <h3>{title}</h3>
        {children}
        <button className="btn wide" type="button" onClick={onClose} style={{ marginTop: 12 }}>Close</button>
      </div>
    </div>
  );
}
