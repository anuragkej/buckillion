import { writeFileSync } from "node:fs";
import { fetchLiveFacts } from "../lib/liveFacts";

async function main(): Promise<void> {
  try {
    const facts = await fetchLiveFacts();
    writeFileSync(new URL("../data/live.json", import.meta.url), `${JSON.stringify(facts, null, 2)}\n`);
    console.log(`Wrote live facts updated ${facts.updatedAsOf}: coach ${facts.headCoach}, heisman ${facts.heisman.length}`);
  } catch (error) {
    console.error("Keeping the last good live facts.", error);
  }
}

void main();
