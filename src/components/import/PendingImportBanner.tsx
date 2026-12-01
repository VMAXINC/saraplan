import { useKeyboard } from "../../hooks/useKeyboard";
import { useI18n } from "../../i18n";
import { XMark } from "../ui/Icon";
import type { PendingImport } from "../../types";

interface PendingImportBannerProps {
  pending: PendingImport;
  onFinish: () => void;
  onDismiss: () => void;
}

export function PendingImportBanner({ pending, onFinish, onDismiss }: PendingImportBannerProps) {
  const { isKeyboardOpen } = useKeyboard();
  const { t } = useI18n();
  if (isKeyboardOpen) return null;
  return (
    <div
      className="no-print fixed inset-x-0 bottom-[calc(var(--sab)+5.25rem)] z-40 px-3 pointer-events-none"
      role="status"
    >
      <div className="pointer-events-auto flex items-center gap-2 max-w-md mx-auto rounded-xl border border-orange-200 bg-orange-50 px-3 py-2 shadow-lg dark:border-orange-900 dark:bg-stone-900">
        <button
          type="button"
          onClick={onFinish}
          className="flex-1 min-w-0 text-left text-sm text-stone-800 dark:text-stone-100"
        >
          {t("Finish importing {title}?", { title: pending.title })}
        </button>
        <button
          type="button"
          onClick={onFinish}
          className="shrink-0 text-xs font-medium text-orange-700 dark:text-orange-300 underline"
        >
          {t("Finish")}
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="p-1 -mr-1 text-stone-400 hover:text-stone-600 dark:hover:text-stone-200"
          aria-label={t("Dismiss")}
        >
          <XMark className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
