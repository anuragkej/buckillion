import type { Answer, Decoy, Prompt } from "@/lib/types";

export type MatchVia = "exact" | "fuzzy";

export type MatchResult =
  | { kind: "hit"; answer: Answer; via: MatchVia }
  | { kind: "decoy"; why: string }
  | { kind: "none" };

export function normalize(raw: string): string {
  const folded = raw.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const spaced = folded
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
  return spaced.replace(/^the\s+/, "");
}

export function squeeze(value: string): string {
  return value.replace(/ /g, "");
}

export function maxFuzzyDistance(length: number): number {
  if (length < 5) return 0;
  if (length <= 9) return 1;
  return 2;
}

export function damerauLevenshtein(a: string, b: string): number {
  const width = b.length + 1;
  let prevPrev = new Array<number>(width);
  let prev = new Array<number>(width);
  let curr = new Array<number>(width);
  for (let j = 0; j < width; j += 1) prev[j] = j;
  for (let i = 1; i <= a.length; i += 1) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        best = Math.min(best, prevPrev[j - 2] + 1);
      }
      curr[j] = best;
    }
    prevPrev = prev;
    prev = curr;
    curr = new Array<number>(width);
  }
  return prev[b.length];
}

type Alias = { answer: Answer; norm: string; squeezed: string };

function aliasesFor(prompt: Prompt): Alias[] {
  return prompt.answers.flatMap((answer) =>
    answer.names.map((name) => {
      const norm = normalize(name);
      return { answer, norm, squeezed: squeeze(norm) };
    }),
  );
}

function uniqueAnswers(rows: Alias[]): Answer[] {
  const seen = new Set<Answer>();
  const out: Answer[] = [];
  for (const row of rows) {
    if (seen.has(row.answer)) continue;
    seen.add(row.answer);
    out.push(row.answer);
  }
  return out;
}

function uniqueTokenHits(aliases: Alias[], norm: string): Answer[] {
  if (norm.includes(" ") || norm.length < 5) return [];
  const hits: Answer[] = [];
  const seen = new Set<Answer>();
  for (const alias of aliases) {
    const tokens = alias.norm.split(" ").filter((token) => token.length >= 3);
    if (!tokens.includes(norm) || seen.has(alias.answer)) continue;
    seen.add(alias.answer);
    hits.push(alias.answer);
  }
  return hits;
}

function decoyHit(decoys: Decoy[], norm: string, squeezed: string): Decoy | null {
  const hits = decoys.filter((decoy) =>
    decoy.names.some((name) => {
      const n = normalize(name);
      return n === norm || squeeze(n) === squeezed;
    }),
  );
  return hits.length === 1 ? hits[0] : null;
}

export function matchAnswer(prompt: Prompt, raw: string): MatchResult {
  const norm = normalize(raw);
  if (!norm) return { kind: "none" };
  const squeezed = squeeze(norm);
  const aliases = aliasesFor(prompt);

  const exact = aliases.find((alias) => alias.norm === norm);
  if (exact) return { kind: "hit", answer: exact.answer, via: "exact" };

  const squeezedHits = uniqueAnswers(aliases.filter((alias) => alias.squeezed === squeezed));
  if (squeezedHits.length === 1) return { kind: "hit", answer: squeezedHits[0], via: "exact" };
  if (squeezedHits.length > 1) return { kind: "none" };

  const tokenHits = uniqueTokenHits(aliases, norm);
  if (tokenHits.length === 1) return { kind: "hit", answer: tokenHits[0], via: "exact" };
  if (tokenHits.length > 1) return { kind: "none" };

  const decoy = decoyHit(prompt.decoys, norm, squeezed);
  if (decoy) return { kind: "decoy", why: decoy.why };

  const limit = maxFuzzyDistance(norm.length);
  if (limit === 0) return { kind: "none" };

  const best = new Map<Answer, number>();
  for (const alias of aliases) {
    if (Math.abs(alias.norm.length - norm.length) > limit) continue;
    const dist = damerauLevenshtein(norm, alias.norm);
    if (dist < 1 || dist > limit) continue;
    const prev = best.get(alias.answer);
    if (prev === undefined || dist < prev) best.set(alias.answer, dist);
  }
  if (best.size === 0) return { kind: "none" };
  let min = Number.POSITIVE_INFINITY;
  for (const dist of best.values()) min = Math.min(min, dist);
  const winners = [...best.entries()].filter(([, dist]) => dist === min);
  if (winners.length !== 1) return { kind: "none" };
  return { kind: "hit", answer: winners[0][0], via: "fuzzy" };
}
