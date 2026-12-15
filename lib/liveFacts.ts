import fallback from "../data/live.json";
import type { Answer, Prompt } from "./types";

export type LiveFacts = {
  updatedAsOf: string;
  source: string;
  heisman: { name: string; year: number }[];
  headCoach: string;
  season: { year: number; record: string };
};

export const FALLBACK_FACTS = fallback as LiveFacts;

const REQUIRED_HEISMAN = ["Les Horvath", "Vic Janowicz", "Howard Cassady", "Archie Griffin", "Eddie George", "Troy Smith"];

export function factsAreValid(facts: LiveFacts): boolean {
  if (!facts || !/^\d{4}-\d{2}-\d{2}$/.test(facts.updatedAsOf)) return false;
  if (!Array.isArray(facts.heisman) || facts.heisman.length < REQUIRED_HEISMAN.length) return false;
  const names = new Set(facts.heisman.map((winner) => winner.name));
  if (!REQUIRED_HEISMAN.every((name) => names.has(name))) return false;
  if (!facts.headCoach || facts.headCoach.split(" ").length < 2) return false;
  if (!/^\d+\s*[-–]\s*\d+$/.test(facts.season?.record ?? "")) return false;
  return true;
}

export function applyLiveFacts(prompts: Prompt[], facts: LiveFacts): Prompt[] {
  if (!factsAreValid(facts)) return prompts;
  return prompts.map((prompt) => {
    if (prompt.id === "heisman") return mergePeople(prompt, facts.heisman.map((winner) => winner.name), "Heisman");
    if (prompt.id === "coaches") return mergePeople(prompt, [facts.headCoach], "coach");
    return prompt;
  });
}

function mergePeople(prompt: Prompt, names: string[], kind: string): Prompt {
  const known = new Set(prompt.answers.flatMap((answer) => answer.names.map((name) => name.toLowerCase())));
  const extras: Answer[] = [];
  for (const name of names) {
    if (known.has(name.toLowerCase())) continue;
    const first = name.split(" ")[0] ?? name;
    extras.push({
      names: first.length >= 3 && first.toLowerCase() !== name.toLowerCase() ? [name, first] : [name],
      points: 10,
      sharePct: 8,
      note: kind === "Heisman" ? "Added from the latest winners list." : "Current head coach.",
    });
  }
  if (!extras.length) return prompt;
  return { ...prompt, answers: [...extras, ...prompt.answers] };
}

type WikiParse = { parse?: { wikitext?: { "*"?: string } } };

async function wikiText(title: string): Promise<string> {
  const url = `https://en.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(title)}&prop=wikitext&format=json&redirects=1`;
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error(`Wikipedia ${response.status} for ${title}`);
  const body = (await response.json()) as WikiParse;
  const text = body.parse?.wikitext?.["*"];
  if (!text) throw new Error(`No wikitext for ${title}`);
  return text;
}

export function parseHeisman(wikitext: string): { name: string; year: number }[] {
  const winners: { name: string; year: number }[] = [];
  const seen = new Set<string>();
  const pattern = /\{\{sortname\|([^}|]+)\|([^}|]+)/g;
  for (const match of wikitext.matchAll(pattern)) {
    const after = wikitext.slice(match.index ?? 0, (match.index ?? 0) + match[0].length + 160);
    const school = after.slice(match[0].length).match(/\[\[(?:\d{4} )?Ohio State[^\]]*\|Ohio State\]\]/);
    if (!school || school.index === undefined || school.index < 20) continue;
    const before = wikitext.slice(Math.max(0, (match.index ?? 0) - 220), match.index);
    const years = [...before.matchAll(/\|((?:19|20)\d{2})\]\]/g)];
    const year = years.length ? Number(years[years.length - 1][1]) : 0;
    const name = `${match[1]} ${match[2]}`.trim();
    if (!name || seen.has(name) || !year) continue;
    seen.add(name);
    winners.push({ name, year });
  }
  return winners.sort((a, b) => a.year - b.year);
}

export function parseSeason(wikitext: string, year: number): { headCoach: string; record: string } | null {
  const coach = wikitext.match(/\| head_coach\s*=\s*\[\[([^\]|]+)/);
  const record = wikitext.match(/\| record\s*=\s*(\d+)\s*[–-]\s*(\d+)/);
  if (!coach || !record) return null;
  return { headCoach: coach[1].trim(), record: `${record[1]}-${record[2]}` };
}

export async function fetchLiveFacts(now = new Date()): Promise<LiveFacts> {
  const [heismanText, seasonText] = await Promise.all([
    wikiText("List of Heisman Trophy winners"),
    wikiText("2026 Ohio State Buckeyes football team"),
  ]);
  const heisman = parseHeisman(heismanText);
  const season = parseSeason(seasonText, 2026);
  const facts: LiveFacts = {
    updatedAsOf: now.toISOString().slice(0, 10),
    source: "Wikipedia",
    heisman,
    headCoach: season?.headCoach ?? "",
    season: { year: 2026, record: season?.record ?? "" },
  };
  if (!factsAreValid(facts)) throw new Error("Live facts failed validation");
  return facts;
}
