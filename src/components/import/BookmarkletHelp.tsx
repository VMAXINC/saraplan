import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { buildBookmarkletHref } from "../../lib/bookmarklet";
import { markBookmarkletInstalled } from "../../lib/platform";
import { useI18n } from "../../i18n";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";

export function BookmarkletHelp() {
  const navigate = useNavigate();
  const { t } = useI18n();
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const href = origin ? buildBookmarkletHref(origin) : "javascript:void(0)";
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      markBookmarkletInstalled();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Card>
      <div className="space-y-3">
        <div>
          <p className="text-sm font-medium text-stone-700 dark:text-stone-200">
            {t("Save to Saraplan bookmarklet")}
          </p>
          <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
            {t("For sites that block Saraplan's server (The Kitchn and similar), save the recipe from your own browser. Drag the button to your bookmarks bar, or copy it and paste it as a bookmark URL.")}
          </p>
        </div>

        {/* React 19 rewrites javascript: hrefs into a throwing stub, so set the
            attribute on the DOM node directly. Without this, dragging the
            button installs a broken bookmark. */}
        <a
          ref={(el) => {
            if (el) el.setAttribute("href", href);
          }}
          onClick={(e) => e.preventDefault()}
          className="cursor-pointer flex items-center justify-center gap-2 rounded-[var(--wk-radius-btn)] bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600"
        >
          {t("Save to Saraplan")}
        </a>
        <p className="text-[11px] text-stone-400 dark:text-stone-500 text-center">
          {t("Desktop: drag the button to your bookmarks bar. Don't click it here.")}
        </p>

        <Button variant="secondary" fullWidth onClick={copy}>
          {copied ? t("Copied") : t("Copy bookmarklet")}
        </Button>

        <ol className="text-xs text-stone-500 dark:text-stone-400 space-y-1.5 list-decimal pl-4">
          <li>{t("Install the bookmarklet once (drag or copy into Bookmarks).")}</li>
          <li>{t("Open the recipe in Safari or Chrome so the page loads normally.")}</li>
          <li>{t("Tap Save to Saraplan in your bookmarks.")}</li>
          <li>{t("A Saraplan tab opens, signs in with your existing session, and saves the recipe.")}</li>
        </ol>

        <p className="text-xs text-stone-500 dark:text-stone-400">
          {t("iOS: bookmark any page, then Edit and paste the copied javascript: URL. Android: Chrome → star the current page → Edit bookmark → paste the same URL.")}
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          {t("Android Share to Saraplan (if the PWA is installed) only sends the URL. The Kitchn still blocks that server fetch; the bookmarklet is the path that works.")}
        </p>
        <button
          type="button"
          onClick={() => navigate("/shortcut")}
          className="text-xs font-medium text-orange-600 dark:text-orange-400 underline"
        >
          {t("iOS: build a Share Sheet shortcut instead")}
        </button>
      </div>
    </Card>
  );
}
