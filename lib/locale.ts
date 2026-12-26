import { cookies } from "next/headers";
import { languageCookie, languageFor, messages } from "./i18n";

export async function locale() {
  const lang = languageFor((await cookies()).get(languageCookie)?.value);
  return { lang, t: messages[lang] };
}
