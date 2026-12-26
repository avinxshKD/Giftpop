import { en } from "./locales/en";
import { es } from "./locales/es";
import { fr } from "./locales/fr";
import { pt } from "./locales/pt";

export type { ErrorKey } from "./locales/en";
export const languages = { en: "English", es: "Español", fr: "Français", pt: "Português" };
export type Language = keyof typeof languages;
export const languageCookie = "giftpop-language";
export const messages = { en, es, fr, pt };

export function languageFor(value?: string | null): Language {
  return value && Object.hasOwn(languages, value) ? value as Language : "en";
}
