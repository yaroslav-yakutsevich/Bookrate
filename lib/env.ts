import { z } from "zod";

// Empty values in .env ("OPENAI_API_KEY=") are treated as "not set".
const optionalString = z
  .string()
  .optional()
  .transform((value) => (value && value.trim() !== "" ? value.trim() : undefined));

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  AUTH_SECRET: z.string().min(1, "AUTH_SECRET is required"),
  BOOKS_PROVIDER: z.enum(["openlibrary", "google"]).default("openlibrary"),
  BOOKS_API_KEY: optionalString,
  OPENAI_API_KEY: optionalString,
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
  // Exchange rate: National Bank of the Republic of Belarus open API.
  NBRB_API_URL: z.string().default("https://api.nbrb.by/exrates/rates/USD?parammode=2"),
  // Used only when the NBRB API is unreachable and no earlier rate is cached. Leave empty to disable the fallback.
  BYN_PER_USD_FALLBACK: z
    .string()
    .optional()
    .transform((value) => {
      const parsed = value ? Number(value.replace(",", ".")) : NaN;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
    }),
  OPENLIBRARY_BASE_URL: z
    .string()
    .optional()
    .transform((value) => (value && value.trim() !== "" ? value.trim() : "https://openlibrary.org").replace(/\/+$/, "")),
  // Any OpenAI-compatible chat completions API works (Gemini, Groq, OpenRouter, Ollama, ...).
  OPENAI_BASE_URL: z
    .string()
    .optional()
    .transform((value) => (value && value.trim() !== "" ? value.trim() : "https://api.openai.com/v1").replace(/\/+$/, "")),
  AI_RESPONSE_LANGUAGE: z.string().default("Russian"),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

/** Validated environment, read lazily so that `next build` does not need secrets. */
export function env(): Env {
  if (!cached) {
    const parsed = envSchema.safeParse(process.env);
    if (!parsed.success) {
      const problems = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
      throw new Error(`Invalid environment configuration: ${problems}`);
    }
    cached = parsed.data;
  }
  return cached;
}
