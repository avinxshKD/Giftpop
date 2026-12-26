import type { Metadata } from "next";
import "@fontsource-variable/eb-garamond";
import "@fontsource-variable/eb-garamond/wght-italic.css";
import "@fontsource-variable/geist";
import "./globals.css";
import "./gifts.css";
import { Nav, Support } from "@/components/nav";
import { LanguageProvider } from "@/components/language";
import { locale } from "@/lib/locale";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await locale();
  return { title: `Giftpop · ${t.hero.join("")}`, description: t.intro, referrer: "no-referrer" };
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { lang } = await locale();
  return <html lang={lang}><body>
    <LanguageProvider initial={lang}>
      <Nav/>
      <main>{children}</main>
      <Support/>
    </LanguageProvider>
  </body></html>;
}
