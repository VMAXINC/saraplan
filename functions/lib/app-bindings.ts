// Keep the app's internal binding names stable across old and new Pages deployments.
const aliases = {
  WHISK_KV: "SARAPLAN_KV",
  WHISK_R2: "SARAPLAN_R2",
  VECTORIZE: "SARAPLAN_VECTORIZE",
  AI: "SARAPLAN_AI",
  WHISK_MCP_TOKEN: "SARAPLAN_MCP_TOKEN",
  APP_SECRET: "SARAPLAN_APP_SECRET",
  GROQ_API_KEY: "SARAPLAN_GROQ_API_KEY",
  OPENAI_API_KEY: "SARAPLAN_OPENAI_API_KEY",
  ANTHROPIC_API_KEY: "SARAPLAN_ANTHROPIC_API_KEY",
  GEMINI_API_KEY: "SARAPLAN_GEMINI_API_KEY",
  XAI_API_KEY: "SARAPLAN_XAI_API_KEY",
  CEREBRAS_API_KEY: "SARAPLAN_CEREBRAS_API_KEY",
  GOOGLE_TRANSLATE_API_KEY: "SARAPLAN_GOOGLE_TRANSLATE_API_KEY",
  CF_ACCOUNT_ID: "SARAPLAN_CF_ACCOUNT_ID",
  CF_BR_TOKEN: "SARAPLAN_CF_BR_TOKEN",
  APIFY_API_TOKEN: "SARAPLAN_APIFY_API_TOKEN",
  UNSPLASH_ACCESS_KEY: "SARAPLAN_UNSPLASH_ACCESS_KEY",
  DEMO_MODE: "SARAPLAN_DEMO_MODE",
  OWNER_PASSWORD: "SARAPLAN_OWNER_PASSWORD",
} as const;

type BindingAliases = typeof aliases;
type LegacyNames<Env> = Extract<keyof Env, keyof BindingAliases>;
type PagesBindings<Env> = Omit<Env, LegacyNames<Env>> &
  Partial<Pick<Env, LegacyNames<Env>>> & {
    [Name in LegacyNames<Env> as BindingAliases[Name]]?: Env[Name];
  };

export function withAppBindings<Env>(
  handler: PagesFunction<Env>,
): PagesFunction<PagesBindings<Env>> {
  return (context) => {
    const env: Record<string, unknown> = { ...context.env };
    for (const [legacy, alias] of Object.entries(aliases)) {
      const value = env[alias];
      if (value == null || (typeof value === "string" && value.trim().length === 0)) continue;
      env[legacy] = value;
    }
    // As before, a deployment must supply each required binding under a supported name.
    return handler({ ...context, env: env as EventContext<Env, string, Record<string, unknown>>["env"] });
  };
}
