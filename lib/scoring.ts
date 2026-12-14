import type { Bearing, Zone } from "@/lib/types";

export const METERS_PER_POINT = 10;
export const MAX_POINTS = 700;
export const MAX_METERS = MAX_POINTS * METERS_PER_POINT;

export const ZONES: Zone[] = [
  {
    id: "cdeck",
    name: "C-Deck",
    minMeters: 0,
    flavor: "Top of the stadium. You can still see the whole campus.",
  },
  {
    id: "oval",
    name: "The Oval",
    minMeters: 1000,
    flavor: "Buckeye trees and the long walk between classes.",
  },
  {
    id: "stacks",
    name: "Thompson Stacks",
    minMeters: 2500,
    flavor: "The main library goes quiet. Fluorescents and carpet.",
  },
  {
    id: "chimes",
    name: "Orton Chimes",
    minMeters: 4000,
    flavor: "Stone and bells. The quad is a rumor from here.",
  },
  {
    id: "tunnels",
    name: "Steam Tunnels",
    minMeters: 6000,
    flavor: "Eight miles of pipe under campus. This is the floor.",
  },
];

export const BEARINGS: Bearing[] = [
  { name: "C-Deck Tourist", minPoints: 0, maxPoints: 150, blurb: "You saw the sky and the scarlet seats." },
  { name: "Oval Regular", minPoints: 151, maxPoints: 250, blurb: "You know the paths between classes." },
  { name: "Stacks Scholar", minPoints: 251, maxPoints: 350, blurb: "You stayed after the obvious answers." },
  { name: "Chime Keeper", minPoints: 351, maxPoints: 449, blurb: "You hear things most people walk past." },
  { name: "One in a Buckillion", minPoints: 450, maxPoints: 700, blurb: "The steam tunnels. Almost nobody gets this far." },
];

export function depthForPoints(points: number): number {
  return points * METERS_PER_POINT;
}

export function zoneForDepth(meters: number): Zone {
  let current = ZONES[0];
  for (const zone of ZONES) {
    if (meters >= zone.minMeters) current = zone;
  }
  return current;
}

export function bearingForScore(points: number): Bearing {
  return (
    BEARINGS.find((band) => points >= band.minPoints && points <= band.maxPoints) ??
    BEARINGS[BEARINGS.length - 1]
  );
}

export function formatMeters(meters: number): string {
  return `${meters.toLocaleString("en-US")} m`;
}
