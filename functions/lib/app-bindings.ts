// Keep the app's internal binding names stable across old and new Pages deployments.
const aliases = {
  WHISK_KV: "SARAPLAN_KV",
  WHISK_R2: "SARAPLAN_R2",
  VECTORIZE: "SARAPLAN_VECTORIZE",
  AI: "SARAPLAN_AI",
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
