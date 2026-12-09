import { afterAll, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const resources = [
  { config: "kv_namespaces", api: "kv_namespaces", tomlField: "id", apiField: "namespace_id", names: ["WHISK_KV", "SARAPLAN_KV"] },
  { config: "r2_buckets", api: "r2_buckets", tomlField: "bucket_name", apiField: "name", names: ["WHISK_R2", "SARAPLAN_R2"] },
  { config: "vectorize", api: "vectorize_bindings", tomlField: "index_name", apiField: "index_name", names: ["VECTORIZE", "SARAPLAN_VECTORIZE"] },
] as const;
type Scope = "production" | "preview";
type Bindings = Record<string, Record<string, Record<string, string>>>;

const folder = mkdtempSync(join(tmpdir(), "pages-binding-check-"));
const configPath = join(folder, "wrangler.toml");
const verifier = fileURLToPath(new URL("../scripts/check-pages-storage.py", import.meta.url));

function toml(scope: Scope) {
  const prefix = scope === "preview" ? "env.preview." : "";
  return resources.flatMap(({ config, tomlField, names }) =>
    names.map(name => `[[${prefix}${config}]]\nbinding = "${name}"\n${tomlField} = "${scope}-${config}"\n`)
  ).join("\n");
}
const validConfig = toml("production") + "\n" + toml("preview");
writeFileSync(configPath, validConfig);
afterAll(() => rmSync(folder, { recursive: true, force: true }));

function fixture(scope: Scope): Bindings {
  return Object.fromEntries(resources.map(({ api, apiField, config, names }) => [
    api, Object.fromEntries(names.map(name => [name, { [apiField]: `${scope}-${config}` }])),
  ]));
}

function verify(scope: Scope | "preview-base", bindings: Bindings, path = configPath) {
  return Bun.spawnSync(["python3", verifier, path, scope], {
    stdin: new TextEncoder().encode(JSON.stringify(bindings)),
  });
}

test.each(["production", "preview"] as const)("accepts paired, environment-specific %s targets", scope => {
  expect(verify(scope, fixture(scope)).exitCode).toBe(0);
});

test("the pre-deploy check allows installing the isolated index but requires existing isolated KV and R2", () => {
  const preview = fixture("preview");
  preview.vectorize_bindings = fixture("production").vectorize_bindings!;
  expect(verify("preview-base", preview).exitCode).toBe(0);
  expect(verify("preview", preview).exitCode).toBe(1);
  delete preview.kv_namespaces!.SARAPLAN_KV;
  expect(verify("preview-base", preview).exitCode).toBe(1);
});

test.each([
  ["preview-r2_buckets", "whisk-photos"],
  ["preview-vectorize", "whisk-recipes"],
])("rejects assigning Preview to the former Production store %s", (previewTarget, formerProduction) => {
  const path = join(folder, `${previewTarget}-former-production.toml`);
  writeFileSync(path, validConfig.replaceAll(`"${previewTarget}"`, `"${formerProduction}"`));
  const result = verify("production", fixture("production"), path);
  expect(result.exitCode).toBe(1);
  expect(result.stderr.toString()).toContain("Preview uses former Production");
});

for (const resource of resources) {
  const { api, apiField, names } = resource;
  const [legacy, alias] = names;
  test.each(["production", "preview"] as const)(`rejects missing and divergent %s ${api} bindings`, scope => {
    for (const name of names) {
      const partial = fixture(scope);
      delete partial[api]![name];
      expect(verify(scope, partial).exitCode).toBe(1);

      const mismatched = fixture(scope);
      mismatched[api]![name]![apiField] = "unexpected-target";
      expect(verify(scope, mismatched).exitCode).toBe(1);
    }
  });

  test(`rejects Preview ${api} even when both names point to the same Production target`, () => {
    const preview = fixture("preview");
    preview[api] = fixture("production")[api]!;
    expect(verify("preview", preview).exitCode).toBe(1);
  });

  test(`rejects shared Wrangler targets for ${api}`, () => {
    const path = join(folder, `${api}-shared.toml`);
    const prod = fixture("production")[api]![legacy]![apiField]!;
    const preview = fixture("preview")[api]![alias]![apiField]!;
    writeFileSync(path, validConfig.replaceAll(`"${preview}"`, `"${prod}"`));
    expect(verify("production", fixture("production"), path).exitCode).toBe(1);
  });
}

test("repo wrangler.toml binds Preview to the Saraplan-named isolated stores", () => {
  const repoConfig = readFileSync(fileURLToPath(new URL("../wrangler.toml", import.meta.url)), "utf8");
  const preview = repoConfig.slice(repoConfig.indexOf("[[env.preview."));
  const production = repoConfig.slice(0, repoConfig.indexOf("[[env.preview."));
  expect(preview.match(/bucket_name = "([^"]+)"/g)).toEqual([
    'bucket_name = "saraplan-photos-preview"',
    'bucket_name = "saraplan-photos-preview"',
  ]);
  expect(preview).toContain('id = "d92074c963d74daba7d6ae56a21f1fe9"');
  expect(repoConfig).not.toContain("whisk-photos-preview");
  expect(production).toContain('bucket_name = "saraplan-photos"');
  expect(production).toContain('id = "7bccbc655fac44cb8e9ae0bd08892b5b"');
});

test("isolation script defaults to the Saraplan-named Preview stores", () => {
  const script = readFileSync(fileURLToPath(new URL("../scripts/isolate-preview-storage.sh", import.meta.url)), "utf8");
  expect(script).toContain('PREVIEW_KV_TITLE="${PREVIEW_KV_TITLE:-saraplan-preview-kv}"');
  expect(script).toContain('PREVIEW_R2_NAME="${PREVIEW_R2_NAME:-saraplan-photos-preview}"');
  expect(script).toContain('PROD_R2_NAME="${PROD_R2_NAME:-saraplan-photos}"');
});
