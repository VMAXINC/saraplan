import { describe, expect, test } from "bun:test";
import { onRequestPost, validTranslationRequest, validTranslationResult } from "../functions/api/discover/translate";

describe("discover translation", () => {
  test("accepts bounded card and recipe text, rejects oversized or malformed requests", () => {
    expect(validTranslationRequest({ language: "ko", cards: [{ title: "Adobo", description: "" }] })).toBe(true);
    expect(validTranslationRequest({ language: "ja", recipe: { title: "Soup", ingredients: [{ name: "salt", unit: "" }], steps: [{ text: "Boil." }] } })).toBe(true);
    expect(validTranslationRequest({ language: "en", cards: [{ title: "Adobo" }] })).toBe(false);
    expect(validTranslationRequest({ language: "ko", cards: Array.from({ length: 13 }, () => ({ title: "Dish" })) })).toBe(false);
    expect(validTranslationRequest({ language: "ko", recipe: { title: "Dish", ingredients: [], steps: [{ text: "x".repeat(1001) }] } })).toBe(false);
  });

  test("returns a cached translation without spending a model call", async () => {
    const cached = JSON.stringify({ cards: [{ title: "아도보" }] });
    const kv = { get: async (key: string) => key.startsWith("discover_translation:") ? cached : null };
    const request = new Request("https://example.test/api/discover/translate", {
      method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
    });
    const response = await onRequestPost({ request, env: { WHISK_KV: kv } } as never);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ cards: [{ title: "아도보" }] });
  });

  test("rejects translated steps that change cooking quantities", () => {
    const source = { recipe: { title: "Soup", ingredients: [{ name: "salt" }], steps: [{ text: "Boil for 15 minutes at 100 C." }] } };
    expect(validTranslationResult({ recipe: { title: "수프", ingredients: [{ name: "소금" }], steps: [{ text: "100도에서 10분 끓이세요." }] } }, source)).toBe(false);
    expect(validTranslationResult({ recipe: { title: "수프", ingredients: [{ name: "소금" }], steps: [{ text: "15분 동안 100도에서 끓이세요." }] } }, source)).toBe(true);
  });

  test("accepts spelled-out quantities rendered as digits while protecting original digits", () => {
    const source = { cards: [{ title: "These 3-Ingredient Croissants Take Under an Hour", description: "Ready in six minutes" }, { title: "Tiramisù Seven-Layer Cookies" }] };
    const translated = { cards: [{ title: "1시간 안에 만드는 3가지 재료 크루아상", description: "6분 만에 완성" }, { title: "티라미수 7겹 쿠키" }] };
    expect(validTranslationResult(translated, source)).toBe(true);
    translated.cards[0]!.title = "1시간 안에 만드는 4가지 재료 크루아상";
    expect(validTranslationResult(translated, source)).toBe(false);
  });

  test("stops before a model call when the monthly reservation limit is reached", async () => {
    const kv = { get: async (key: string) => key.startsWith("discover_translation_characters:") ? "250000" : null };
    const request = new Request("https://example.test/api/discover/translate", {
      method: "POST", body: JSON.stringify({ language: "ja", cards: [{ title: "Adobo" }] }),
    });
    const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
    expect(response.status).toBe(429);
  });

  test("does not reserve budget when no translation model is configured", async () => {
    const kv = { get: async () => null, put: () => { throw new Error("unexpected write"); } };
    const request = new Request("https://example.test/api/discover/translate", {
      method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
    });
    const response = await onRequestPost({ request, env: { WHISK_KV: kv } } as never);
    expect(response.status).toBe(503);
  });

  test("reserves budget and caches a validated model response", async () => {
    const values = new Map<string, string>();
    const kv = {
      get: async (key: string) => values.get(key) ?? null,
      put: async (key: string, value: string, options?: { expirationTtl?: number }) => {
        if (key.startsWith("discover_translation:v2:")) expect(options).toBeUndefined();
        values.set(key, value);
      },
    };
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input, init) => {
      expect(String(input)).toBe("https://translation.googleapis.com/language/translate/v2?key=test-only");
      expect(init?.headers).toEqual({ "Content-Type": "application/json" });
      return new Response(JSON.stringify({
      data: { translations: [{ translatedText: "아도보" }] },
    }), { headers: { "Content-Type": "application/json" } });
    };
    try {
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(response.status).toBe(200);
      expect(response.headers.get("x-goog-api-key")).toBeNull();
      expect(await response.json()).toEqual({ cards: [{ title: "아도보" }] });
      expect([...values.keys()].some((key) => key.startsWith("discover_translation_characters:"))).toBe(true);
      expect([...values.keys()].some((key) => key.startsWith("discover_translation:"))).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("keeps an unsafe numeric translation in its source language without losing the batch", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => Response.json({ data: { translations: [
      { translatedText: "수프 10" }, { translatedText: "따뜻한 수프" }, { translatedText: "파이" },
    ] } });
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [
          { title: "Soup 15", description: "Warm soup" }, { title: "Pie" },
        ] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ cards: [
        { title: "Soup 15", description: "따뜻한 수프" }, { title: "파이" },
      ] });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
  test("reports only the provider status when Cloud Translation rejects a translation", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("sensitive provider diagnostics", { status: 429 });
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(response.status).toBe(502);
      expect(await response.json()).toEqual({ error: "Translation provider failed", providerStatus: 429 });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("reports a safe Google error reason without exposing the provider message", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: {
      status: "INVALID_ARGUMENT", message: "API key not valid: sensitive value",
      details: [{ reason: "API_KEY_INVALID" }],
    } }), { status: 400 });
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(await response.json()).toEqual({ error: "Translation provider failed", providerStatus: 400, providerReason: "API_KEY_INVALID" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("classifies a provider precondition without returning details", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response(JSON.stringify({ error: {
      status: "FAILED_PRECONDITION",
      message: "Gemini API free tier is not available in your country. Project details are private.",
    } }), { status: 400 });
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(await response.json()).toEqual({ error: "Translation provider failed", providerStatus: 400,
        providerReason: "FAILED_PRECONDITION", providerHint: "FREE_TIER_REGION" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("translates every recipe field while preserving structure and quantities", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (_input, init) => {
      const body = JSON.parse(String(init?.body)) as { q: string[]; target: string; format: string };
      expect(body).toEqual({ q: ["Soup", "Hot soup", "salt", "tsp", "Broth", "Boil 15 minutes", "Cook", "Dinner"], target: "ko", format: "text" });
      const translated = ["수프", "뜨거운 수프", "소금", "작은술", "국물", "15분 끓이세요", "조리", "저녁"];
      return Response.json({ data: { translations: translated.map((translatedText) => ({ translatedText })) } });
    };
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", recipe: {
          title: "Soup", description: "Hot soup", ingredients: [{ name: "salt", unit: "tsp", group: "Broth" }],
          steps: [{ text: "Boil 15 minutes", group: "Cook" }], tags: ["Dinner"],
        } }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ recipe: {
        title: "수프", description: "뜨거운 수프", ingredients: [{ name: "소금", unit: "작은술", group: "국물" }],
        steps: [{ text: "15분 끓이세요", group: "조리" }], tags: ["저녁"],
      } });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });});
