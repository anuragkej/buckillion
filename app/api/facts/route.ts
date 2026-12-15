import { FALLBACK_FACTS, factsAreValid, fetchLiveFacts, type LiveFacts } from "@/lib/liveFacts";

export const revalidate = 86400;

export async function GET(): Promise<Response> {
  let facts: LiveFacts = FALLBACK_FACTS;
  try {
    const fresh = await fetchLiveFacts();
    if (factsAreValid(fresh)) facts = fresh;
  } catch {
    facts = FALLBACK_FACTS;
  }
  return Response.json(facts);
}
