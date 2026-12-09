import { expect, test } from "bun:test";
import { onRequest as authenticate } from "../functions/api/_middleware";
import { onRequestDelete as deleteRecipe } from "../functions/api/recipes/[id]";
import { onRequestPut as saveTags } from "../functions/api/tags";
import { onRequest as servePhoto } from "../functions/photos/[[path]]";
import { onRequest as mcp } from "../functions/mcp";
import { withAppBindings } from "../functions/lib/app-bindings";

test("blank string aliases fall back and configured secret text stays verbatim", async () => {
  const handle = withAppBindings<{ APP_SECRET: string }>(({ env }) => new Response(JSON.stringify(env.APP_SECRET)));
  for (const [alias, expected] of [
    ["", "legacy fixture"],
    [" \t\n", "legacy fixture"],
    ["  alias fixture  ", "  alias fixture  "],
  ]) {
    const response = await handle({
      env: { APP_SECRET: "legacy fixture", SARAPLAN_APP_SECRET: alias },
    } as Parameters<typeof handle>[0]);
    expect(await response.json()).toBe(expected);
  }
});

test("API auth and writes select the same KV binding during the transition", async () => {
  for (const useAlias of [false, true]) {
    const calls: string[] = [];
    const active = {
      async get(key: string) {
        calls.push(key);
        return "{}";
      },
      async put(key: string) {
        calls.push(key);
      },
    };
    const inactive = {
      get() { throw new Error("legacy KV read after selecting its alias"); },
      put() { throw new Error("legacy KV write after selecting its alias"); },
    };
    const env = useAlias
      ? { SARAPLAN_KV: active, WHISK_KV: inactive }
      : { WHISK_KV: active };
    const request = new Request("https://example.test/api/tags", {
      method: "PUT",
      headers: { Authorization: "Bearer synthetic-session" },
      body: JSON.stringify({ tags: [] }),
    });
    const context = { request, env, data: {} };
    const response = await authenticate({
      ...context,
      next: () => saveTags(context as unknown as Parameters<typeof saveTags>[0]),
    } as unknown as Parameters<typeof authenticate>[0]);
    expect(response.status).toBe(200);
    expect(calls).toEqual(["session:synthetic-session", "tags:index"]);
  }
});

test("public photo reads prefer the R2 alias and work with the legacy binding", async () => {
  const bucket = {
    async get(key: string) {
      expect(key).toBe("photos/example.jpg");
      return { body: "photo bytes", etag: "test-etag" };
    },
  };
  for (const env of [{ SARAPLAN_R2: bucket, WHISK_R2: { get: () => null } }, { WHISK_R2: bucket }]) {
    const response = await servePhoto({
      env,
      params: { path: ["example.jpg"] },
    } as unknown as Parameters<typeof servePhoto>[0]);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("photo bytes");
  }
});

test("recipe deletion uses the selected KV and Vectorize bindings", async () => {
  const deleted: string[] = [];
  const pending: Promise<unknown>[] = [];
  const response = await deleteRecipe({
    params: { id: "synthetic-recipe" },
    env: {
      SARAPLAN_KV: {
        async get() { return []; },
        async put() {},
        async delete(key: string) { deleted.push(key); },
      },
      SARAPLAN_VECTORIZE: {
        async deleteByIds(ids: string[]) { deleted.push(...ids); },
      },
      VECTORIZE: { deleteByIds() { throw new Error("legacy Vectorize selected"); } },
    },
    waitUntil: (promise: Promise<unknown>) => pending.push(promise),
  } as unknown as Parameters<typeof deleteRecipe>[0]);
  await Promise.all(pending);
  expect(response.status).toBe(204);
  expect(deleted).toEqual(["recipe:synthetic-recipe", "synthetic-recipe"]);
});

test("MCP authorizes with the alias and continues to fail closed without a dedicated token", async () => {
  const request = () => new Request("https://example.test/mcp", {
    method: "POST",
    headers: { Authorization: "Bearer synthetic-mcp-secret" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
  });
  const kv = { get: async () => null };
  for (const env of [
    { WHISK_MCP_TOKEN: "synthetic-mcp-secret", WHISK_KV: kv },
    { SARAPLAN_MCP_TOKEN: "synthetic-mcp-secret", WHISK_MCP_TOKEN: "outdated", SARAPLAN_KV: kv },
  ]) {
    const response = await mcp({ request: request(), env } as unknown as Parameters<typeof mcp>[0]);
    expect(response.status).toBe(200);
    expect((await response.json()).result.tools.length).toBeGreaterThan(0);
  }
  const response = await mcp({
    request: request(),
    env: { SARAPLAN_APP_SECRET: "synthetic-mcp-secret" },
  } as unknown as Parameters<typeof mcp>[0]);
  expect(response.status).toBe(401);
});
