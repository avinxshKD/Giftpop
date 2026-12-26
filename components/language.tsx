"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { languageCookie, messages, type Language } from "@/lib/i18n";

const LanguageContext = createContext<{ lang: Language; choose: (lang: Language) => void }>({
  lang: "en", choose: () => {},
});

export function LanguageProvider({ initial, children }: { initial: Language; children: ReactNode }) {
  const [lang, setLang] = useState(initial);
  const router = useRouter();
  function choose(next: Language) {
    if (next === lang) return;
    setLang(next);
    document.documentElement.lang = next;
    document.cookie = `${languageCookie}=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
    router.refresh();
  }
  return <LanguageContext value={{ lang, choose }}>{children}</LanguageContext>;
}

export function useLanguage() {
  const { lang, choose } = useContext(LanguageContext);
  return { lang, choose, t: messages[lang] };
}
