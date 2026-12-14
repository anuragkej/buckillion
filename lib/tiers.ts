import type { Points, TierId } from "@/lib/types";

export type TierMeta = {
  id: TierId;
  label: string;
  points: Points;
  emoji: string;
  flavor: string;
  color: string;
};

const TIERS: Record<TierId, TierMeta> = {
  miss: {
    id: "miss",
    label: "Whiff",
    points: 0,
    emoji: "⬛",
    flavor: "Whiff. The descent stalls.",
    color: "#8d93a0",
  },
  squirrel: {
    id: "squirrel",
    label: "Squirrel",
    points: 10,
    emoji: "🐿️",
    flavor: "A squirrel on the Oval could have gotten that one.",
    color: "#c4a574",
  },
  tooClever: {
    id: "tooClever",
    label: "Too Clever",
    points: 15,
    emoji: "🤓",
    flavor: "Too clever. The crowd was already there.",
    color: "#d7d3ea",
  },
  buckeye: {
    id: "buckeye",
    label: "Buckeye",
    points: 30,
    emoji: "🌰",
    flavor: "A real buckeye answer. Down you go.",
    color: "#e10600",
  },
  goldPants: {
    id: "goldPants",
    label: "Gold Pants",
    points: 60,
    emoji: "🏅",
    flavor: "Gold pants. You earned the charm.",
    color: "#f0c14a",
  },
  chime: {
    id: "chime",
    label: "Chime",
    points: 85,
    emoji: "🔔",
    flavor: "That one rings. Most people walk past it.",
    color: "#9ad7ff",
  },
  buckillion: {
    id: "buckillion",
    label: "One in a Buckillion",
    points: 100,
    emoji: "💎",
    flavor: "One in a Buckillion.",
    color: "#ffd7a8",
  },
};

export function tierMeta(tier: TierId): TierMeta {
  switch (tier) {
    case "miss":
    case "squirrel":
    case "tooClever":
    case "buckeye":
    case "goldPants":
    case "chime":
    case "buckillion":
      return TIERS[tier];
    default: {
      const exhaustive: never = tier;
      return exhaustive;
    }
  }
}

export function tierForPoints(points: number): TierId {
  switch (points) {
    case 0:
      return "miss";
    case 10:
      return "squirrel";
    case 15:
      return "tooClever";
    case 30:
      return "buckeye";
    case 60:
      return "goldPants";
    case 85:
      return "chime";
    case 100:
      return "buckillion";
    default:
      return "miss";
  }
}

export const TIER_ORDER: TierId[] = [
  "buckillion",
  "chime",
  "goldPants",
  "buckeye",
  "tooClever",
  "squirrel",
  "miss",
];
