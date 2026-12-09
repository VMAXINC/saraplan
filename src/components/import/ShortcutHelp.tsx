import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildShortcutJavaScript } from "../../lib/bookmarklet";
import { useI18n } from "../../i18n";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { ChevronLeft } from "../ui/Icon";

export function ShortcutHelp() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const js = origin ? buildShortcutJavaScript(origin) : "";
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(js);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="min-h-screen pb-24">
      <div className="px-4 pt-[calc(var(--sat)+1rem)] pb-6 max-w-lg mx-auto space-y-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-lg text-stone-600 dark:text-stone-300"
            aria-label={t("Back")}
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold dark:text-stone-100">{t("iOS Shortcut")}</h1>
        </div>

        <p className="text-sm text-stone-600 dark:text-stone-400">
          {t("Shortcuts cannot be signed or built on Linux. Build this one on your iPhone so Safari's share sheet can send a Kitchn (or any) recipe page to Saraplan.")}
        </p>

        <Card>
          <ol className="text-sm text-stone-600 dark:text-stone-300 space-y-3 list-decimal pl-5">
            <li>{t("Open the Shortcuts app and tap +. Name it Save to Saraplan.")}</li>
            <li>{t("Tap the shortcut info button. Turn on Show in Share Sheet.")}</li>
            <li>{t("Under Receive, choose Safari web pages (URLs optional).")}</li>
            <li>
              {t("Add Run JavaScript on Web Page. Paste the script below. It finds Recipe JSON-LD, encodes it, and builds")}
              {" "}<code className="text-xs break-all">{origin || "https://your-saraplan"}/import/ld#ld=…</code>
              {" "}{t("Shortcuts cannot gzip, so it uses the uncompressed #ld= hash.")}
            </li>
            <li>{t("Add Open URLs and pass the JavaScript result.")}</li>
            <li>{t("In Safari, open the recipe so the page loads, then Share → Save to Saraplan.")}</li>
          </ol>
        </Card>

        <Card>
          <div className="space-y-3">
            <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
              {t("Run JavaScript on Web Page")}
            </p>
            <textarea
              readOnly
              value={js}
              rows={8}
              className="w-full text-[11px] font-mono rounded-lg border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 p-2 text-stone-700 dark:text-stone-300"
            />
            <Button variant="secondary" fullWidth onClick={copy}>
              {copied ? t("Copied") : t("Copy JavaScript")}
            </Button>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {t("The origin is baked in ({origin}). Rebuild the shortcut if you switch instances. Desktop and iOS can also use the", { origin: origin || t("this Saraplan") })}{" "}
              <button
                type="button"
                onClick={() => navigate("/settings?tab=data")}
                className="text-orange-600 dark:text-orange-400 underline"
              >
                {t("Save to Saraplan bookmarklet")}
              </button>
              .
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
