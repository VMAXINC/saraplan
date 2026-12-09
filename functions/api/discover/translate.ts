import { withAppBindings } from "../../lib/app-bindings";
import type { ProviderEnv } from "../../lib/ai-providers";

interface Env extends ProviderEnv { WHISK_KV: KVNamespace; GOOGLE_TRANSLATE_API_KEY?: string }

type Language = "ja" | "ko";
interface CardText { title: string; description?: string }
interface RecipeText extends CardText {
  ingredients: { name: string; unit?: string; group?: string }[];
  steps: { text: string; group?: string }[];
  tags?: string[];
}

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { "Content-Type": "application/json" },
});

function validText(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= max;
}

function optionalText(value: unknown, max: number): boolean {
  return value === undefined || (typeof value === "string" && value.length <= max);
}

function sameNumbers(source: string, translated: string): boolean {
  const required: string[] = [...(source.match(/\d+(?:[.,]\d+)*/g) ?? [])];
  const actual = translated.match(/\d+(?:[.,]\d+)*/g) ?? [];
  const written: Record<string, string> = {
    zero: "0", one: "1", two: "2", three: "3", four: "4", five: "5", six: "6",
    seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12",
  };
  const optional = [...source.matchAll(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/gi)]
    .map((match) => written[match[1]!.toLowerCase()]!);
  for (const match of source.matchAll(/\b(?:a|an)\s+(?:hour|minute|second|day|week)\b/gi)) optional.push("1");
  for (const number of actual) {
    const index = required.indexOf(number);
    if (index >= 0) required.splice(index, 1);
    else {
      const optionalIndex = optional.indexOf(number);
      if (optionalIndex < 0) return false;
      optional.splice(optionalIndex, 1);
    }
  }
  return required.length === 0;
}

export function validTranslationRequest(body: unknown): body is { language: Language; cards?: CardText[]; recipe?: RecipeText } {
  if (!body || typeof body !== "object") return false;
  const value = body as Record<string, unknown>;
  if (value.language !== "ja" && value.language !== "ko") return false;
  if (Array.isArray(value.cards) && !value.recipe) {
    return value.cards.length > 0 && value.cards.length <= 12 && value.cards.every((card: unknown) =>
      !!card && typeof card === "object" && validText((card as CardText).title, 250) &&
      optionalText((card as CardText).description, 650));
  }
  const recipe = value.recipe as RecipeText | undefined;
  return !!recipe && !value.cards && validText(recipe.title, 250) &&
    optionalText(recipe.description, 1200) &&
    Array.isArray(recipe.ingredients) && recipe.ingredients.length <= 80 &&
    recipe.ingredients.every((ingredient) => validText(ingredient?.name, 250) &&
      optionalText(ingredient.unit, 50) && optionalText(ingredient.group, 100)) &&
    Array.isArray(recipe.steps) && recipe.steps.length <= 60 &&
    recipe.steps.every((step) => validText(step?.text, 1000) &&
      optionalText(step.group, 100)) &&
    (recipe.tags === undefined || Array.isArray(recipe.tags) && recipe.tags.length <= 30 && recipe.tags.every((tag) => validText(tag, 100))) &&
    JSON.stringify(recipe).length <= 24000;
}

export function validTranslationResult(result: unknown, body: { cards?: CardText[]; recipe?: RecipeText }): boolean {
  if (!result || typeof result !== "object") return false;
  const translated = result as { cards?: CardText[]; recipe?: RecipeText };
  if (body.cards) return Array.isArray(translated.cards) && translated.cards.length === body.cards.length &&
    translated.cards.every((card, index) => validText(card?.title, 500) &&
      optionalText(card.description, 1300) && (!body.cards?.[index]?.description || !!card.description) &&
      sameNumbers(body.cards![index]!.title, card.title) &&
      (!body.cards![index]!.description || sameNumbers(body.cards![index]!.description!, card.description!)));
  return !!body.recipe && !!translated.recipe && validText(translated.recipe.title, 500) &&
    sameNumbers(body.recipe.title, translated.recipe.title) &&
    optionalText(translated.recipe.description, 2400) &&
    (!body.recipe.description || !!translated.recipe.description && sameNumbers(body.recipe.description, translated.recipe.description)) &&
    Array.isArray(translated.recipe.ingredients) && translated.recipe.ingredients.length === body.recipe.ingredients.length &&
    translated.recipe.ingredients.every((ingredient, index) => validText(ingredient?.name, 500) &&
      sameNumbers(body.recipe!.ingredients[index]!.name, ingredient.name) && optionalText(ingredient.unit, 100) && optionalText(ingredient.group, 200)) &&
    Array.isArray(translated.recipe.steps) && translated.recipe.steps.length === body.recipe.steps.length &&
    translated.recipe.steps.every((step, index) => validText(step?.text, 2000) && optionalText(step.group, 200) &&
      sameNumbers(body.recipe!.steps[index]!.text, step.text)) &&
    (!body.recipe.tags || Array.isArray(translated.recipe.tags) && translated.recipe.tags.length === body.recipe.tags.length && translated.recipe.tags.every((tag) => validText(tag, 200)));
}

export const onRequestPost = withAppBindings<Env>(async ({ request, env }) => {
  if (Number(request.headers.get("Content-Length")) > 26000) return json({ error: "Translation request too large" }, 413);
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 26000) return json({ error: "Translation request too large" }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: "Invalid JSON" }, 400); }
  if (!validTranslationRequest(body)) return json({ error: "Invalid translation request" }, 400);

  const input = JSON.stringify(body);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  const hash = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  const cacheKey = `discover_translation:${body.recipe ? "v3" : "v2"}:${hash}`;
  const cached = await env.WHISK_KV.get(cacheKey);
  if (cached) return new Response(cached, { headers: { "Content-Type": "application/json" } });

  if (!env.GOOGLE_TRANSLATE_API_KEY) return json({ error: "Translation model unavailable" }, 503);
  const language = body.language;
  const output = structuredClone(body.cards ? { cards: body.cards } : { recipe: body.recipe });
  const fields: { source: string; set: (value: string) => void }[] = [];
  function collect(node: unknown): void {
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      if (typeof value === "string" && value.length > 0) {
        fields.push({ source: value, set: (translated) => { (node as Record<string, unknown>)[key] = translated; } });
      } else collect(value);
    }
  }
  collect(output);
  const characters = fields.reduce((total, field) => total + field.source.length, 0);
  // Cloud Translation Basic is $20 per million characters; 250k caps monthly spend at $5.
  const budgetKey = `discover_translation_characters:${new Date().toISOString().slice(0, 7)}`;
  const used = Number(await env.WHISK_KV.get(budgetKey)) || 0;
  if (used + characters > 250000) return json({ error: "Monthly translation budget reached" }, 429);
  // shortcut: KV increments can race under concurrent requests; use an atomic counter if traffic grows.
  await env.WHISK_KV.put(budgetKey, String(used + characters), { expirationTtl: 35 * 24 * 60 * 60 });

  try {
    async function translate(q: string[], format: "text" | "html" = "text"): Promise<string[]> {
      const provider = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(env.GOOGLE_TRANSLATE_API_KEY!)}`, {
        method: "POST", signal: AbortSignal.timeout(30000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q, target: language, format }),
      });
      if (!provider.ok) throw new Error(`Google Translation API error ${provider.status}: ${await provider.text()}`);
      const result = await provider.json() as { data?: { translations?: { translatedText?: unknown }[] } };
      const translations = result.data?.translations;
      if (!Array.isArray(translations) || translations.length !== q.length ||
        translations.some((item) => !validText(item.translatedText, 2400))) throw new Error("Invalid translation result");
      return translations.map((item) => item.translatedText as string);
    }
    for (let start = 0; start < fields.length; start += 100) {
      const batch = fields.slice(start, start + 100);
      const translations = await translate(batch.map((field) => field.source));
      for (const [index, field] of batch.entries()) {
        field.set(translations[index]!);
        if (validTranslationResult(output, body)) continue;
        field.set(field.source);
        if (!body.recipe || !/\d/.test(field.source)) continue;
        const numbers = field.source.match(/\d+(?:[.,]\d+)*/g) ?? [];
        const protectedText = field.source.replace(/\d+(?:[.,]\d+)*/g, (_, offset: number) => {
          const position = (field.source.slice(0, offset).match(/\d+(?:[.,]\d+)*/g) ?? []).length;
          return `<span class="notranslate">${numbers[position]}</span>`;
        });
        const retryCost = protectedText.length;
        const current = Number(await env.WHISK_KV.get(budgetKey)) || 0;
        if (current + retryCost > 250000) continue;
        await env.WHISK_KV.put(budgetKey, String(current + retryCost), { expirationTtl: 35 * 24 * 60 * 60 });
        const [retried] = await translate([protectedText], "html");
        const clean = retried?.replace(/<span\b[^>]*>([^<]*)<\/span>/gi, "$1").replace(/<[^>]*>/g, "");
        if (clean && validText(clean, 2400)) {
          field.set(clean);
          if (!validTranslationResult(output, body)) field.set(field.source);
        }
      }
    }
    if (!validTranslationResult(output, body)) return json({ error: "Invalid translation result" }, 502);
    const response = JSON.stringify(output);
    await env.WHISK_KV.put(cacheKey, response);
    return new Response(response, { headers: { "Content-Type": "application/json" } });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const providerStatus = / API error (\d{3}):/.exec(message)?.[1];
    // Expose only the status, never the provider response (which may include request data).
    if (providerStatus) {
      let providerReason: string | undefined;
      let providerHint: string | undefined;
      try {
        const payload = JSON.parse(message.slice(message.indexOf(": ") + 2)) as {
          error?: { status?: unknown; message?: unknown; details?: { reason?: unknown }[] };
        };
        const reason = payload.error?.details?.find((detail) => detail.reason)?.reason ?? payload.error?.status;
        if (typeof reason === "string" && /^[A-Z_]{3,40}$/.test(reason)) providerReason = reason;
        const detail = typeof payload.error?.message === "string" ? payload.error.message.toLowerCase() : "";
        if (/free tier/.test(detail) && /country|region|location/.test(detail)) providerHint = "FREE_TIER_REGION";
        else if (/billing|paid tier|payment|prepay|credit/.test(detail)) providerHint = "BILLING";
        else if (/country|region|location/.test(detail)) providerHint = "REGION";
        else if (/not allowed|not eligible|not authorized|permission|access/.test(detail)) providerHint = "ACCESS";
        else if (/model/.test(detail)) providerHint = "MODEL";
        else if (/enable.*api|api.*enable/.test(detail)) providerHint = "API_DISABLED";
      } catch { /* The provider may return a non-JSON error. */ }
      return json({ error: "Translation provider failed", providerStatus: Number(providerStatus), providerReason, providerHint }, 502);
    }
    return json({ error: "Translation failed" }, 502);
  }
});
