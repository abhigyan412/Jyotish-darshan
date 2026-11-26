// ============================================================
// llm.ts
// Single source of truth for which LLM provider and models the app uses.
// Every route talks to an OpenAI-compatible /chat/completions endpoint,
// so switching provider is an env change, not a code change.
//
// Env vars:
//   OPENAI_API_KEY         — required
//   OPENAI_BASE_URL        — optional, defaults to https://api.openai.com/v1
//   OPENAI_MODEL_FAST      — classifier + quick replies
//   OPENAI_MODEL_STANDARD  — most readings
//   OPENAI_MODEL_DEEP      — deep / synthesis-heavy readings
// ============================================================

export type ModelTier = "fast" | "standard" | "deep";

export const LLM_BASE_URL = (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");

export function getLlmApiKey(): string {
  return process.env.OPENAI_API_KEY || "";
}

const MODELS: Record<ModelTier, string> = {
  fast:     process.env.OPENAI_MODEL_FAST     || "gpt-4.1-mini",
  standard: process.env.OPENAI_MODEL_STANDARD || "gpt-4.1",
  deep:     process.env.OPENAI_MODEL_DEEP     || "gpt-4.1",
};

export function resolveModel(tier: ModelTier): string {
  return MODELS[tier] ?? MODELS.standard;
}

export const CLASSIFIER_MODEL = MODELS.fast;
