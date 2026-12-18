import type { Answer, Decoy, Prompt } from "@/lib/types";

export type MatchVia = "exact" | "fuzzy";

export type MatchResult =
  | { kind: "hit"; answer: Answer; via: MatchVia }
  | { kind: "decoy"; why: string }
  | { kind: "none" };

const FILLERS = new Set([
  "a",
  "an",
  "answer",
  "definitely",
  "do",
  "going",
  "i",
  "is",
  "its",
  "just",
  "like",
  "maybe",
  "my",
  "of",
  "on",
  "out",
  "the",
  "think",
  "wanna",
  "we",
  "yeah",
]);

const ABBREV: Record<string, string> = { st: "state", univ: "university" };

export function normalize(raw: string): string {
  const folded = raw.normalize("NFKD").replace(/[\u0300-\u036f]/g, "");
  const spaced = folded
    .toLowerCase()
    .replace(/['’]/g, "")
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

export function stemToken(token: string): string {
  if (token === "ms" || token === "mz") return "m";
  if (token === "grey") return "gray";
  if (token.length <= 3) return token;
  let word = token;
  if (word.endsWith("ing") && word.length >= 6) {
    word = word.slice(0, -3);
    const last = word[word.length - 1];
    if (last && last !== "s" && word.length >= 4 && word[word.length - 2] === last) {
      word = word.slice(0, -1);
    }
  } else if (word.endsWith("ied") && word.length >= 5) {
    word = `${word.slice(0, -3)}y`;
  } else if (word.endsWith("ed") && word.length >= 5) {
    const stem = word.slice(0, -2);
    if (stem.length >= 3) word = stem;
  } else if (
    word.endsWith("es") &&
    word.length >= 5 &&
    (word.endsWith("ses") || word.endsWith("xes") || word.endsWith("zes") || word.endsWith("ches") || word.endsWith("shes"))
  ) {
    word = word.slice(0, -2);
  } else if (word.endsWith("s") && !word.endsWith("ss") && word.length >= 5) {
    word = word.slice(0, -1);
  }
  return word;
}

export function contentTokens(raw: string): string[] {
  const norm = normalize(raw);
  if (!norm) return [];
  const tokens: string[] = [];
  for (const part of norm.split(" ")) {
    if (FILLERS.has(part)) continue;
    const stemmed = stemToken(part);
    if (!stemmed || FILLERS.has(stemmed)) continue;
    tokens.push(stemmed);
  }
  return tokens;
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

function entriesFor(prompt: Prompt, includeAliases: boolean): Alias[] {
  return prompt.answers.flatMap((answer) => {
    const phrases = includeAliases ? [...answer.names, ...(answer.aliases ?? [])] : answer.names;
    return phrases.map((name) => {
      const norm = normalize(name);
      return { answer, norm, squeezed: squeeze(norm) };
    });
  });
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

function groupsFrom(phrases: string[]): string[][] {
  const seen = new Set<string>();
  const groups: string[][] = [];
  for (const phrase of phrases) {
    const tokens = contentTokens(phrase);
    if (!tokens.length) continue;
    const key = tokens.join("\0");
    if (seen.has(key)) continue;
    seen.add(key);
    groups.push(tokens);
  }
  return groups;
}

function nameGroupsFor(answer: Answer): string[][] {
  return groupsFrom(answer.names);
}

function groupsFor(answer: Answer): string[][] {
  return groupsFrom([...answer.names, ...(answer.aliases ?? [])]);
}

function abbrevBlocks(prompt: Prompt, answer: Answer, guess: string[], group: string[]): boolean {
  const expanded: string[] = [];
  for (const token of guess) {
    if (group.includes(token)) continue;
    const full = ABBREV[token];
    if (full) expanded.push(full);
  }
  if (!expanded.length) return false;
  for (const other of prompt.answers) {
    if (other === answer) continue;
    for (const otherGroup of nameGroupsFor(other)) {
      if (!group.every((token) => otherGroup.includes(token))) continue;
      if (expanded.some((token) => otherGroup.includes(token) && !group.includes(token))) return true;
    }
  }
  return false;
}

function universeFor(answer: Answer): Set<string> {
  const universe = new Set<string>();
  for (const group of groupsFor(answer)) {
    for (const token of group) universe.add(token);
  }
  return universe;
}

function covers(guess: string[], group: string[]): boolean {
  if (!group.length) return false;
  const have = new Set(guess);
  return group.every((token) => have.has(token));
}

function leftoverIsTypo(answer: Answer, token: string): boolean {
  const limit = maxFuzzyDistance(token.length);
  if (!limit) return false;
  for (const word of universeFor(answer)) {
    if (word === token || Math.abs(word.length - token.length) > limit) continue;
    const dist = damerauLevenshtein(token, word);
    if (dist >= 1 && dist <= limit) return true;
  }
  return false;
}

function keywordHit(prompt: Prompt, guess: string[], strict: boolean): Answer | null {
  let bestLen = 0;
  const winners: Answer[] = [];
  for (const answer of prompt.answers) {
    let local = 0;
    for (const group of groupsFor(answer)) {
      if (!covers(guess, group)) continue;
      if (abbrevBlocks(prompt, answer, guess, group)) continue;
      if (strict) {
        const used = new Set(group);
        const dirty = guess.some((token) => !used.has(token) && leftoverIsTypo(answer, token));
        if (dirty) continue;
      }
      local = Math.max(local, group.length);
    }
    if (!local) continue;
    if (local > bestLen) {
      bestLen = local;
      winners.length = 0;
      winners.push(answer);
    } else if (local === bestLen && !winners.includes(answer)) {
      winners.push(answer);
    }
  }
  return winners.length === 1 ? winners[0] : null;
}

function subsetHit(prompt: Prompt, guess: string[]): Answer | null {
  if (!guess.length) return null;
  if (guess.length === 1 && guess[0].length < 5) return null;
  const hits: Answer[] = [];
  for (const answer of prompt.answers) {
    const universe = universeFor(answer);
    if (guess.every((token) => universe.has(token))) hits.push(answer);
  }
  return hits.length === 1 ? hits[0] : null;
}

function nameVocab(prompt: Prompt): string[] {
  const vocab = new Set<string>();
  for (const answer of prompt.answers) {
    for (const group of nameGroupsFor(answer)) {
      for (const token of group) vocab.add(token);
    }
  }
  return [...vocab];
}

function fuzzTokens(guess: string[], vocab: string[]): string[] | null {
  let changed = false;
  const mapped: string[] = [];
  for (const token of guess) {
    if (vocab.includes(token)) {
      mapped.push(token);
      continue;
    }
    const limit = maxFuzzyDistance(token.length);
    if (!limit) {
      mapped.push(token);
      continue;
    }
    let best: string[] = [];
    let bestDist = limit;
    for (const word of vocab) {
      if (Math.abs(word.length - token.length) > limit) continue;
      const dist = damerauLevenshtein(token, word);
      if (dist < 1 || dist > limit) continue;
      if (dist < bestDist) {
        bestDist = dist;
        best = [word];
      } else if (dist === bestDist && !best.includes(word)) {
        best.push(word);
      }
    }
    if (best.length === 1) {
      mapped.push(best[0]);
      changed = true;
    } else {
      mapped.push(token);
    }
  }
  return changed ? mapped : null;
}

function exactDecoy(decoys: Decoy[], norm: string, squeezed: string): Decoy | null {
  const exact = decoys.filter((decoy) =>
    decoy.names.some((name) => {
      const n = normalize(name);
      return n === norm || squeeze(n) === squeezed;
    }),
  );
  return exact.length === 1 ? exact[0] : null;
}

function looseDecoy(decoys: Decoy[], guess: string[]): Decoy | null {
  const loose = decoys.filter((decoy) => decoy.names.some((name) => covers(guess, contentTokens(name))));
  return loose.length === 1 ? loose[0] : null;
}

function matchPrepared(prompt: Prompt, norm: string, guess: string[], allowFuzzy: boolean): MatchResult {
  const squeezed = squeeze(norm);
  const labeled = entriesFor(prompt, true);
  const names = entriesFor(prompt, false);

  const exact = labeled.find((alias) => alias.norm === norm);
  if (exact) return { kind: "hit", answer: exact.answer, via: "exact" };

  const squeezedHits = uniqueAnswers(labeled.filter((alias) => alias.squeezed === squeezed));
  if (squeezedHits.length === 1) return { kind: "hit", answer: squeezedHits[0], via: "exact" };
  if (squeezedHits.length > 1) return { kind: "none" };

  const tokenHits = uniqueTokenHits(names, norm);
  if (tokenHits.length === 1) return { kind: "hit", answer: tokenHits[0], via: "exact" };

  const decoy = exactDecoy(prompt.decoys, norm, squeezed);
  if (decoy) return { kind: "decoy", why: decoy.why };

  if (!guess.length) return { kind: "none" };

  const covered = keywordHit(prompt, guess, true);
  if (covered) return { kind: "hit", answer: covered, via: "exact" };

  const subset = subsetHit(prompt, guess);
  if (subset) return { kind: "hit", answer: subset, via: "exact" };

  const broaderDecoy = looseDecoy(prompt.decoys, guess);
  if (broaderDecoy) return { kind: "decoy", why: broaderDecoy.why };

  if (!allowFuzzy) return { kind: "none" };

  const limit = maxFuzzyDistance(norm.length);
  if (limit > 0) {
    const best = new Map<Answer, number>();
    for (const alias of names) {
      if (Math.abs(alias.norm.length - norm.length) > limit) continue;
      const dist = damerauLevenshtein(norm, alias.norm);
      if (dist < 1 || dist > limit) continue;
      const prev = best.get(alias.answer);
      if (prev === undefined || dist < prev) best.set(alias.answer, dist);
    }
    if (best.size > 0) {
      let min = Number.POSITIVE_INFINITY;
      for (const dist of best.values()) min = Math.min(min, dist);
      const winners = [...best.entries()].filter(([, dist]) => dist === min);
      if (winners.length === 1) return { kind: "hit", answer: winners[0][0], via: "fuzzy" };
    }
  }

  const fuzzed = fuzzTokens(guess, nameVocab(prompt));
  if (fuzzed) {
    const fuzzyCover = keywordHit(prompt, fuzzed, false);
    if (fuzzyCover) return { kind: "hit", answer: fuzzyCover, via: "fuzzy" };
    const fuzzySubset = subsetHit(prompt, fuzzed);
    if (fuzzySubset) return { kind: "hit", answer: fuzzySubset, via: "fuzzy" };
  }

  return { kind: "none" };
}

function exactHit(result: MatchResult): MatchResult {
  if (result.kind === "hit") return { kind: "hit", answer: result.answer, via: "exact" };
  return result;
}

export function matchAnswer(prompt: Prompt, raw: string): MatchResult {
  const norm = normalize(raw);
  if (!norm) return { kind: "none" };
  const guess = contentTokens(raw);
  const direct = matchPrepared(prompt, norm, guess, true);
  if (direct.kind !== "none") return direct;

  if (guess.includes("x") && guess.includes("m")) {
    const rewritten = guess.map((token) => (token === "x" ? "cross" : token)).join(" ");
    const next = matchPrepared(prompt, normalize(rewritten), contentTokens(rewritten), false);
    if (next.kind !== "none") return exactHit(next);
  }

  if (guess.includes("st")) {
    const rewritten = guess.map((token) => (token === "st" ? "state" : token)).join(" ");
    const next = matchPrepared(prompt, normalize(rewritten), contentTokens(rewritten), false);
    if (next.kind !== "none") return exactHit(next);
  }

  return { kind: "none" };
}
