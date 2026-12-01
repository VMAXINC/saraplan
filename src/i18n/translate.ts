import { messages } from "./messages";

export type Language = "en" | "ja" | "ko";
export type TranslationParams = Record<string, string | number>;

export function translate(language: Language, english: string, params?: TranslationParams): string {
  const template = language === "en" ? english : (messages[language][english] ?? english);
  return params
    ? template.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
        params[name] === undefined ? placeholder : String(params[name]))
    : template;
}

export function translateCurrent(english: string, params?: TranslationParams): string {
  const current = typeof document === "undefined" ? "en" : document.documentElement.lang;
  const language: Language = current === "ja" || current === "ko" ? current : "en";
  const providerFor = /^Unknown provider for (.+?): (.+)$/.exec(english);
  if (providerFor) return translate(language, "Unknown provider for {feature}: {provider}", { feature: providerFor[1] ?? "", provider: providerFor[2] ?? "" });
  const provider = /^Unknown provider: (.+)$/.exec(english);
  if (provider) return translate(language, "Unknown provider: {provider}", { provider: provider[1] ?? "" });
  return translate(language, english, params);
}