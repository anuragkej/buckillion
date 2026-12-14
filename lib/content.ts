import promptsJson from "@/data/prompts.json";
import scheduleJson from "@/data/schedule.json";
import type { Prompt, Schedule } from "@/lib/types";

export const PROMPTS = promptsJson as Prompt[];
export const SCHEDULE = scheduleJson as Schedule;

const byId = new Map(PROMPTS.map((prompt) => [prompt.id, prompt]));

export function promptById(id: string): Prompt {
  const prompt = byId.get(id);
  if (!prompt) {
    throw new Error(`Unknown prompt: ${id}`);
  }
  return prompt;
}
