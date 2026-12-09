"""Verify Pages storage aliases against both environments in wrangler.toml."""

import json
import sys
import tomllib


RESOURCES = (
    ("kv_namespaces", "kv_namespaces", "id", "namespace_id", "WHISK_KV", "SARAPLAN_KV"),
    ("r2_buckets", "r2_buckets", "bucket_name", "name", "WHISK_R2", "SARAPLAN_R2"),
    ("vectorize", "vectorize_bindings", "index_name", "index_name", "VECTORIZE", "SARAPLAN_VECTORIZE"),
)
FORMER_PRODUCTION = {
    "r2_buckets": "whisk-photos",
    "vectorize_bindings": "whisk-recipes",
}


def check(config, scope, live):
    preview = config["env"]["preview"]
    for wrangler_key, api_key, config_field, api_field, legacy, alias in RESOURCES:
        names = (legacy, alias)
        targets = []
        for env in (config, preview):
            bindings = {
                item["binding"]: item[config_field] for item in env[wrangler_key]
            }
            old, new = (bindings.get(name) for name in names)
            if not isinstance(old, str) or not old.strip() or old != new:
                raise ValueError(f"Missing or mismatched Wrangler aliases for {api_key}")
            targets.append(old)
        if targets[0] == targets[1]:
            raise ValueError(f"Preview and Production share Wrangler {api_key}")
        if targets[1] == FORMER_PRODUCTION.get(api_key):
            raise ValueError(f"Preview uses former Production {api_key}")

        if scope == "preview-base" and api_key == "vectorize_bindings":
            # The upload installs the isolated index. Post-deploy checks both live copies.
            continue
        bindings = live.get(api_key) or {}
        expected = targets[0 if scope == "production" else 1]
        if any((bindings.get(name) or {}).get(api_field) != expected for name in names):
            raise ValueError(f"Missing, shared, or unexpected {scope} {api_key}")
        if api_key == "r2_buckets":
            if any((bindings[name].get("jurisdiction") or "default") != "default" for name in names):
                raise ValueError(f"Unexpected {scope} R2 jurisdiction")


if __name__ == "__main__":
    config_path, scope = sys.argv[1:]
    if scope not in ("production", "preview", "preview-base"):
        sys.exit("Invalid Pages verification scope")
    with open(config_path, "rb") as config_file:
        try:
            check(tomllib.load(config_file), scope, json.load(sys.stdin))
        except (KeyError, TypeError, ValueError) as error:
            sys.exit(f"Pages storage verification failed: {error}")
