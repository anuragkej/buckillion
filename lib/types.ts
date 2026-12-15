export const POINT_VALUES = [0, 10, 15, 30, 60, 85, 100] as const;

export type Points = (typeof POINT_VALUES)[number];

export type TierId =
  | "miss"
  | "squirrel"
  | "tooClever"
  | "buckeye"
  | "goldPants"
  | "chime"
  | "buckillion";

export type Answer = {
  names: string[];
  points: Exclude<Points, 0>;
  sharePct: number;
  note: string;
  /** Extra fan phrasings. Each one is a keyword set, matched after stemming. */
  keywords?: string[];
};

export type Decoy = {
  names: string[];
  why: string;
};

export type Prompt = {
  id: string;
  text: string;
  hint: string;
  source: string;
  tags: string[];
  golden: string;
  goldenWhy: string;
  decoys: Decoy[];
  answers: Answer[];
};

export type Schedule = {
  startDate: string;
  timeZone: string;
  sets: string[][];
};

export type ZoneId = "cdeck" | "oval" | "stacks" | "chimes" | "tunnels";

export type Zone = {
  id: ZoneId;
  name: string;
  minMeters: number;
  flavor: string;
};

export type Bearing = {
  name: string;
  minPoints: number;
  maxPoints: number;
  blurb: string;
};
