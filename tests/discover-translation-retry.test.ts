import { test, expect } from "bun:test";
import { onRequestPost } from "../functions/api/discover/translate";

test("retries recipe steps with protected quantities and caches the repaired result", async () => {
  const originalFetch = globalThis.fetch;
  const calls: string[][] = [];
  globalThis.fetch = async (_input, init) => {
    const payload = JSON.parse(String(init?.body)) as { q: string[]; format: string };
    calls.push(payload.q);
    if (payload.format === "html") {
      expect(payload.q[0]).toContain('<span class="notranslate">8</span>');
      return Response.json({ data: { translations: [{ translatedText: '팬에 <span class="notranslate">8</span>인치 팬케이크를 굽습니다.' }] } });
    }
    return Response.json({ data: { translations: [
      { translatedText: "감자전" }, { translatedText: "팬에 20센티미터 팬케이크를 굽습니다." },
    ] } });
  };
  try {
    const values = new Map<string, string>();
    const kv = {
      get: async (key: string) => values.get(key) ?? null,
      put: async (key: string, value: string) => { values.set(key, value); },
    };
    const request = () => new Request("https://example.test/api/discover/translate", {
      method: "POST", body: JSON.stringify({ language: "ko", recipe: {
        title: "Potato pancake", ingredients: [], steps: [{ text: "Cook an 8-inch pancake in the pan." }],
      } }),
    });
    const first = await onRequestPost({ request: request(), env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
    expect(first.status).toBe(200);
    expect((await first.json() as { recipe: { steps: { text: string }[] } }).recipe.steps[0]?.text).toContain("8인치");
    const second = await onRequestPost({ request: request(), env: { WHISK_KV: kv, GOOGLE_TRANSLATE_API_KEY: "test-only" } } as never);
    expect(second.status).toBe(200);
    expect(calls).toHaveLength(2);
    expect([...values.keys()].some((key) => key.startsWith("discover_translation:v3:"))).toBe(true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});