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

  test("stops before a model call when the monthly reservation limit is reached", async () => {
    const kv = { get: async (key: string) => key.startsWith("discover_translation_budget:") ? "120" : null };
    const request = new Request("https://example.test/api/discover/translate", {
      method: "POST", body: JSON.stringify({ language: "ja", cards: [{ title: "Adobo" }] }),
    });
    const response = await onRequestPost({ request, env: { WHISK_KV: kv, GEMINI_API_KEY: "test-only" } } as never);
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
      put: async (key: string, value: string) => { values.set(key, value); },
    };
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async (input) => {
      expect(String(input)).toContain("/models/gemini-3.5-flash-lite:generateContent");
      return new Response(JSON.stringify({
      candidates: [{ content: { parts: [{ text: JSON.stringify({ cards: [{ title: "아도보" }] }) }] } }],
    }), { headers: { "Content-Type": "application/json" } });
    };
    try {
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GEMINI_API_KEY: "test-only" } } as never);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ cards: [{ title: "아도보" }] });
      expect([...values.keys()].some((key) => key.startsWith("discover_translation_budget:"))).toBe(true);
      expect([...values.keys()].some((key) => key.startsWith("discover_translation:"))).toBe(true);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("reports only the provider status when Gemini rejects a translation", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => new Response("sensitive provider diagnostics", { status: 429 });
    try {
      const kv = { get: async () => null, put: async () => {} };
      const request = new Request("https://example.test/api/discover/translate", {
        method: "POST", body: JSON.stringify({ language: "ko", cards: [{ title: "Adobo" }] }),
      });
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GEMINI_API_KEY: "test-only" } } as never);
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
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GEMINI_API_KEY: "test-only" } } as never);
      expect(await response.json()).toEqual({ error: "Translation provider failed", providerStatus: 400, providerReason: "API_KEY_INVALID" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  test("classifies a paid-tier precondition without returning Google details", async () => {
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
      const response = await onRequestPost({ request, env: { WHISK_KV: kv, GEMINI_API_KEY: "test-only" } } as never);
      expect(await response.json()).toEqual({ error: "Translation provider failed", providerStatus: 400,
        providerReason: "FAILED_PRECONDITION", providerHint: "FREE_TIER_REGION" });
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
