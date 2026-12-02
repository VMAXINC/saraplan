import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";
import { Check, Globe, Moon, Sun } from "./Icon";

interface ThemeLanguageControlsProps {
  resolvedTheme: "light" | "dark";
  onSetTheme: (theme: "light" | "dark") => void;
}

export function ThemeLanguageControls({ resolvedTheme, onSetTheme }: ThemeLanguageControlsProps) {
  const { language, setLanguage, t } = useI18n();
  const [languageOpen, setLanguageOpen] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!languageOpen) return;
    const close = (event: PointerEvent) => {
      if (!languageRef.current?.contains(event.target as Node)) setLanguageOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLanguageOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [languageOpen]);

  const themeLabel = t(resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  return (
    <>
      <button type="button" onClick={() => onSetTheme(resolvedTheme === "dark" ? "light" : "dark")}
        className="p-2 rounded-lg text-stone-400 hover:text-orange-500 dark:text-stone-500 dark:hover:text-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
        aria-label={themeLabel} title={themeLabel}>
        {resolvedTheme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>
      <div ref={languageRef} className="relative shrink-0">
        <button type="button" onClick={() => setLanguageOpen((open) => !open)}
          className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-2 text-stone-500 hover:text-orange-500 dark:text-stone-400 dark:hover:text-orange-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          aria-label={t("Language")} aria-expanded={languageOpen} aria-haspopup="true" title={t("Language")}>
          <Globe className="h-4 w-4" />
          <span className="text-[10px] font-semibold">{language.toUpperCase()}</span>
        </button>
        {languageOpen && (
          <div className="absolute right-0 top-full z-50 mt-1 min-w-32 rounded-lg border border-stone-200 bg-white p-1 shadow-lg dark:border-stone-700 dark:bg-stone-900">
            {([["en", "English"], ["ja", "日本語"], ["ko", "한국어"]] as const).map(([code, label]) => (
              <button key={code} type="button" onClick={() => { setLanguage(code); setLanguageOpen(false); }}
                className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-stone-700 hover:bg-orange-50 dark:text-stone-200 dark:hover:bg-stone-800"
                aria-current={language === code ? "true" : undefined}>
                {label}{language === code && <Check className="h-4 w-4 text-orange-500" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
