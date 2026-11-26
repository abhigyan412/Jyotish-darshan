// ============================================================
// openaiClassifierClient.ts
// Minimal adapter so queryClassifier.ts's Stage 2 AI fallback
// (classifyWithAI) can call OpenAI's /chat/completions API.
//
// queryClassifier.ts expects an object shaped like:
//   { messages: { create({ model, max_tokens, messages }) => { content: [{type, text}] } } }
// This wraps a fetch call to match that shape, so the classifier
// stays provider-agnostic.
//
// Cost note: this only runs when Stage 1 pattern matching fails
// to find a confident match (the ambiguous minority of messages).
// ============================================================

import { LLM_BASE_URL, CLASSIFIER_MODEL } from "@/lib/llm";

export function createClassifierClient(apiKey: string) {
  return {
    messages: {
      async create(params: {
        model: string;
        max_tokens: number;
        messages: Array<{ role: string; content: string }>;
      }) {
        const res = await fetch(`${LLM_BASE_URL}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          // Force the cheap classifier model regardless of what's passed in,
          // since this client is single-purpose (classification only).
          body: JSON.stringify({
            model: CLASSIFIER_MODEL,
            max_completion_tokens: params.max_tokens,
            stream: false,
            // JSON mode: guarantees parseable output (no ```json fences)
            response_format: { type: "json_object" },
            messages: params.messages,
          }),
        });

        if (!res.ok) {
          const errBody = await res.text().catch(() => "");
          throw new Error(`Classifier call failed: ${res.status} ${errBody.slice(0, 200)}`);
        }

        const json = await res.json();
        const text = json?.choices?.[0]?.message?.content ?? "";

        // Match the shape classifyWithAI() expects: content[0].type === "text"
        return {
          content: [{ type: "text", text }],
        };
      },
    },
  };
}
